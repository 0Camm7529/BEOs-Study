import test from 'node:test';
import assert from 'node:assert/strict';
import { uint8ArrayToBase64Url } from '../api/lib/firebase-auth.js';
import {
  parseExamTxt,
  getSampleExamTxt,
  normalizeExamPayload,
  checkExamRankEligibility,
  buildPublicExamQuestions,
  gradeExamSubmission,
} from '../api/lib/exam-parser.js';
import {
  normalizePdfBase64,
  normalizeGeminiPdfResult,
  parsePdfWithGemini,
} from '../api/lib/pdf-gemini.js';
import { handleExamRequest } from '../api/lib/exam-service.js';
import { StoreError, resolveVipState, resolveSvipState } from '../api/lib/firestore.js';
import { RateLimiter } from '../api/lib/rate-limit.js';

const PROJECT_ID = 'beos-34c67';
const ADMIN_UID = 'admin-exam-001';
const STUDENT_UID = 'student-001';
const VIP_UID = 'vip-001';
const SVIP_UID = 'svip-001';

// Ephemeral RSA-2048 keypair for real RS256 Firebase ID token tests
const rsaPair = await crypto.subtle.generateKey(
  {
    name: 'RSASSA-PKCS1-v1_5',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256',
  },
  true,
  ['sign', 'verify']
);
const publicJwk = await crypto.subtle.exportKey('jwk', rsaPair.publicKey);
publicJwk.kid = 'exam-test-key-1';
publicJwk.alg = 'RS256';
publicJwk.use = 'sig';
const jwkProvider = async () => [publicJwk];

async function signToken(uid, email = `${uid}@beosstudio.app`) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = uint8ArrayToBase64Url(
    new TextEncoder().encode(JSON.stringify({ alg: 'RS256', kid: 'exam-test-key-1', typ: 'JWT' }))
  );
  const payload = uint8ArrayToBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        iss: `https://securetoken.google.com/${PROJECT_ID}`,
        aud: PROJECT_ID,
        auth_time: nowSec - 10,
        user_id: uid,
        sub: uid,
        iat: nowSec - 10,
        exp: nowSec + 3600,
        email,
      })
    )
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      rsaPair.privateKey,
      new TextEncoder().encode(`${header}.${payload}`)
    )
  );
  return `${header}.${payload}.${uint8ArrayToBase64Url(sig)}`;
}

/**
 * Atomic in-memory store mirroring FirestoreRestStore transactional semantics.
 */
class AtomicExamStore {
  constructor() {
    this.users = new Map();
    this.exams = new Map();
    this.access = new Map();
    this.txKeys = new Map();
    this.transactions = [];
    this.results = new Map();
    this.txChain = Promise.resolve();
  }

  runExclusive(fn) {
    const next = this.txChain.then(fn, fn);
    this.txChain = next.catch(() => {});
    return next;
  }

  async getUserProfile(uid) {
    const u = this.users.get(uid);
    return u ? { id: uid, ...structuredClone(u) } : null;
  }

  async listCustomExams() {
    return [...this.exams.values()]
      .map((e) => structuredClone(e))
      .sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
  }

  async getCustomExam(examId) {
    const e = this.exams.get(examId);
    return e ? structuredClone(e) : null;
  }

  async saveCustomExam({ examId, data, isCreate = false }) {
    return this.runExclusive(async () => {
      if (isCreate && this.exams.has(examId)) {
        return { exam: structuredClone(this.exams.get(examId)), duplicatePrevented: true };
      }
      const saved = { ...structuredClone(data), id: examId };
      this.exams.set(examId, saved);
      return { exam: structuredClone(saved), duplicatePrevented: false };
    });
  }

  async deleteCustomExam(examId) {
    this.exams.delete(examId);
    return { deleted: true, id: examId };
  }

  async getCustomExamAccess(uid, examId) {
    const doc = this.access.get(`${uid}__${examId}`);
    return doc ? structuredClone(doc) : null;
  }

  async listCoinTransactions(limit = 100) {
    return structuredClone(this.transactions)
      .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0))
      .slice(0, limit);
  }

  async saveCustomExamResult(uid, resultId, data) {
    this.results.set(`${uid}__${resultId}`, structuredClone(data));
    return { id: resultId, ...data };
  }

  async enterCustomExamTransaction({ uid, examId, isAdmin = false, requestId = null, nowMs = Date.now() }) {
    await Promise.resolve();
    return this.runExclusive(async () => {
      const exam = this.exams.get(examId);
      if (!exam) throw new StoreError('Đề thi không tồn tại.', 'EXAM_NOT_FOUND', 404);
      if (exam.status !== 'published' && !isAdmin) {
        throw new StoreError('Đề thi chưa được xuất bản.', 'EXAM_NOT_PUBLISHED', 403);
      }

      const user = this.users.get(uid) || { coins: 0 };
      const currentCoins = Number(user.coins) || 0;
      const vipState = resolveVipState(user.vipUntil, nowMs);
      const svipState = resolveSvipState(user.svipUntil, nowMs);
      const effectiveRank = isAdmin ? 'TEACHER' : svipState.isSvip ? 'SVIP' : vipState.isVip ? 'VIP' : 'STUDENT';
      const eligibility = checkExamRankEligibility(exam, { isAdmin, isVip: vipState.isVip, isSvip: svipState.isSvip });
      if (!eligibility.allowed) {
        throw new StoreError(eligibility.reason, 'RANK_FORBIDDEN', 403);
      }

      const accessId = `${uid}__${examId}`;
      const safeReqId = typeof requestId === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(requestId) ? requestId : null;
      const idemId = safeReqId ? `${uid}__${examId}__${safeReqId}` : null;

      if (idemId && this.txKeys.has(idemId)) {
        const prev = this.txKeys.get(idemId);
        return {
          accessId,
          examId,
          coins: currentCoins,
          charged: 0,
          fee: prev.amount,
          status: prev.status,
          reused: true,
          effectiveRank,
          exam: structuredClone(exam),
        };
      }

      const existingAccess = this.access.get(accessId);
      if (existingAccess && existingAccess.status === 'active') {
        return {
          accessId,
          examId,
          coins: currentCoins,
          charged: 0,
          fee: existingAccess.feePaid,
          status: 'reused',
          reused: true,
          effectiveRank,
          exam: structuredClone(exam),
        };
      }

      const fee = !isAdmin && exam.coinFeeEnabled ? Math.max(0, Math.floor(Number(exam.coinFee) || 0)) : 0;
      if (fee > 0 && currentCoins < fee) {
        throw new StoreError('Số dư coins không đủ.', 'INSUFFICIENT_COINS', 400);
      }

      const newCoins = currentCoins - fee;
      const nowIso = new Date(nowMs).toISOString();
      const txId = crypto.randomUUID().replace(/-/g, '');
      const status = isAdmin ? 'admin_bypass' : fee > 0 ? 'charged' : 'free';

      if (fee > 0) {
        this.users.set(uid, { ...user, coins: newCoins, updatedAt: nowIso });
      }
      this.access.set(accessId, {
        accessId,
        uid,
        examId,
        examTitle: exam.title,
        feePaid: fee,
        effectiveRank,
        status: 'active',
        txId,
        enteredAt: nowIso,
      });
      this.transactions.push({
        txId,
        uid,
        userEmail: user.email || null,
        examId,
        examTitle: exam.title,
        type: 'custom_exam_entry',
        status,
        amount: fee,
        balanceBefore: currentCoins,
        balanceAfter: newCoins,
        effectiveRank,
        idempotencyKey: idemId,
        createdAt: nowIso,
      });
      if (idemId) {
        this.txKeys.set(idemId, { txId, amount: fee, status });
      }

      return {
        accessId,
        examId,
        txId,
        coins: newCoins,
        previousCoins: currentCoins,
        charged: fee,
        fee,
        status,
        reused: false,
        effectiveRank,
        exam: structuredClone(exam),
      };
    });
  }

  async markCustomExamAccessSubmitted({ uid, examId, scoreOutOf10 = null, nowMs = Date.now() }) {
    const accessId = `${uid}__${examId}`;
    const doc = this.access.get(accessId);
    if (doc) {
      doc.status = 'submitted';
      doc.scoreOutOf10 = scoreOutOf10;
      doc.submittedAt = new Date(nowMs).toISOString();
    }
    return { ok: true, accessId };
  }
}

function makeEnv(extra = {}) {
  return {
    FIREBASE_PROJECT_ID: PROJECT_ID,
    ADMIN_UID: ADMIN_UID,
    ...extra,
  };
}

function makeReq(path, { method = 'GET', token = null, body = null } = {}) {
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (body !== null) headers.set('Content-Type', 'application/json');
  return new Request(`https://beos.test${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
}

// 1. TXT Full Parse (TN, DS, TLN, DA, HDG)
test('TXT parser parses complete exam with TN, DS, TLN, DA, HDG and Unicode symbols', () => {
  const res = parseExamTxt(getSampleExamTxt());
  assert.equal(res.ok, true);
  assert.equal(res.errors.length, 0);
  assert.equal(res.tn.length, 2);
  assert.equal(res.ds.length, 1);
  assert.equal(res.tln.length, 2);
  assert.equal(res.tn[0].answer, 'C');
  assert.equal(res.tn[0].answerSource, 'document');
  assert.deepEqual(res.ds[0].answer, [true, false, true, false]);
  assert.equal(res.tln[0].answer, '5');
  assert.equal(res.tln[1].answer, '10');
  assert.match(res.tn[0].explanation, /2·4 \+ 3 = 11/);
});

// 2. TXT missing #DA flags questions cleanly without failing import
test('TXT parser allows missing #DA and flags every question as missing answer', () => {
  const txt = `Đề thiếu đáp án
#TN
1. 2 + 2 = ? | A. 3 | B. 4 | C. 5 | D. 6
#TLN
1. Căn bậc hai của 81 là bao nhiêu?`;
  const res = parseExamTxt(txt);
  assert.equal(res.ok, true);
  assert.equal(res.hasAnswerSection, false);
  assert.equal(res.summary.missingAnswersCount, 2);
  assert.equal(res.tn[0].answer, null);
  assert.equal(res.tn[0].answerSource, 'missing');
  assert.equal(res.tln[0].answerSource, 'missing');
  assert.ok(res.warnings.length > 0);
});

// 3. TXT syntax error reporting with exact line & question number
test('TXT parser reports exact line and question errors without dropping invalid data', () => {
  const txt = `Đề lỗi cú pháp
#TN
1. Câu thiếu phương án | A. 1 | B. 2
2. Câu đúng | A. 1 | B. 2 | C. 3 | D. 4
#DA
TN: 1Z 2B
DS: 1DS`;
  const res = parseExamTxt(txt);
  assert.equal(res.ok, false);
  assert.equal(res.tn.length, 2); // Does not silently drop invalid question
  assert.ok(res.errors.some((e) => e.section === 'TN' && e.questionNumber === 1 && e.line === 3));
  assert.ok(res.errors.some((e) => e.section === 'DA' && e.line === 6));
  assert.ok(res.errors.some((e) => e.section === 'DA' && e.line === 7));
});

// 4. Flexible section order + multiline preservation + math/chem Unicode
test('TXT parser handles flexible section ordering and multiline chemistry/math questions', () => {
  const txt = `Đề Hóa & Toán linh hoạt
#DA
TLN: 1=9,8
TN: 1B
#TLN
1. Tính gia tốc trọng trường g (m/s²):
Lấy gần đúng 2 chữ số.
#TN
1. Phản ứng trung hòa:
HCl + NaOH → ? | A. Na₂O + H₂ | B. NaCl + H₂O | C. NaOH + Cl₂ | D. H₂ + Cl₂`;
  const res = parseExamTxt(txt);
  assert.equal(res.ok, true);
  assert.equal(res.tln[0].answer, '9,8');
  assert.match(res.tln[0].question, /Lấy gần đúng 2 chữ số/);
  assert.equal(res.tn[0].answer, 'B');
  assert.match(res.tn[0].question, /HCl \+ NaOH → \?/);
});

// 5. PDF validation, answerSource distinction (document vs ai_inferred vs missing), missing API key
test('PDF helper rejects non-PDF bytes and distinguishes document vs ai_inferred vs missing answers', async () => {
  assert.throws(() => normalizePdfBase64(btoa('not a pdf file')), /PDF/);

  const rawAiJson = {
    title: 'Đề PDF mẫu',
    hasEmbeddedAnswerTable: true,
    documentNotes: ['Trang 2 có hình vẽ hình chóp.'],
    tn: [
      {
        number: 1,
        question: '1 + 1 = ?',
        options: ['A. 1', 'B. 2', 'C. 3', 'D. 4'],
        answer: 'B',
        answerSource: 'document',
        hasVisualElement: false,
        needsReview: false,
      },
      {
        number: 2,
        question: 'Câu có hình',
        options: ['A. 1', 'B. 2', 'C. 3', 'D. 4'],
        answer: 'C',
        answerSource: 'ai_inferred',
        pageNumber: 2,
        hasVisualElement: true,
        needsReview: true,
      },
      {
        number: 3,
        question: 'Câu không có đáp án',
        options: ['A. 1', 'B. 2', 'C. 3', 'D. 4'],
        answer: '',
        answerSource: 'missing',
        needsReview: true,
      },
    ],
    ds: [],
    tln: [],
  };

  // Strict mode (allowAiInference = false) downgrades ai_inferred to missing!
  const strict = normalizeGeminiPdfResult(rawAiJson, { allowAiInference: false });
  assert.equal(strict.tn[0].answerSource, 'document');
  assert.equal(strict.tn[0].options[1], '2'); // stripped duplicate "B. "
  assert.equal(strict.tn[1].answerSource, 'missing');
  assert.equal(strict.tn[1].answer, null);
  assert.equal(strict.tn[1].hasVisualElement, true);

  // With allowAiInference = true, preserves explicit ai_inferred label (never document!)
  const withAi = normalizeGeminiPdfResult(rawAiJson, { allowAiInference: true });
  assert.equal(withAi.tn[1].answerSource, 'ai_inferred');
  assert.equal(withAi.tn[1].answer, 'C');
  assert.equal(withAi.tn[1].needsReview, true);
  assert.equal(withAi.summary.documentAnswersCount, 1);
  assert.equal(withAi.summary.aiInferredAnswersCount, 1);
  assert.equal(withAi.summary.missingAnswersCount, 1);

  // Missing GEMINI_API_KEY fails clearly without fake data
  await assert.rejects(
    () => parsePdfWithGemini({ pdfBase64: btoa('%PDF-1.4\n%test'), env: {} }),
    (err) => err.code === 'GEMINI_NOT_CONFIGURED' && err.status === 503
  );
});

// 6. Subject / category / timer / question count caps & explicit selection
test('normalizeExamPayload validates subjects, categories, timer, section count caps and selection', () => {
  const parsed = parseExamTxt(getSampleExamTxt());
  const badCap = normalizeExamPayload({
    title: 'Test',
    subject: 'hoahoc',
    category: 'hk1',
    durationMinutes: 45,
    allowedRanks: ['VIP'],
    tn: parsed.tn,
    ds: parsed.ds,
    tln: parsed.tln,
    tnCount: 99, // exceeds available 2
  });
  assert.match(badCap.error, /TN/);

  const okSubset = normalizeExamPayload({
    title: 'Đề rút gọn',
    subject: 'toan',
    category: 'thpt',
    isUnlimitedTime: true,
    allowedRanks: ['SVIP'],
    coinFeeEnabled: true,
    coinFee: 10,
    tn: parsed.tn,
    ds: parsed.ds,
    tln: parsed.tln,
    tnCount: 1,
    selectionConfig: {
      tnCount: 1,
      tnSelectedIds: [parsed.tn[1].id],
    },
  });
  assert.equal(okSubset.error, undefined);
  assert.equal(okSubset.data.tnCount, 1);
  assert.deepEqual(okSubset.data.selectionConfig.tnSelectedIds, [parsed.tn[1].id]);
  const pubQs = buildPublicExamQuestions(okSubset.data);
  assert.equal(pubQs.tn.length, 1);
  assert.equal(pubQs.tn[0].id, parsed.tn[1].id);
  assert.equal('answer' in pubQs.tn[0], false); // answers never leaked!
});

// 7. End-to-end API flow: admin auth, draft/publish idempotency, rank enforcement, coin deduction, double-charge protection, grading
test('Full /api/exams/* flow enforces admin auth, ranks, atomic coins, idempotency, and server grading', async () => {
  const store = new AtomicExamStore();
  const rateLimiter = new RateLimiter();
  const nowMs = Date.parse('2026-12-31T10:00:00.000Z');
  const futureIso = '2027-01-31T10:00:00.000Z';

  store.users.set(STUDENT_UID, { coins: 3, email: 'student@beosstudio.app' });
  store.users.set(VIP_UID, { coins: 25, vipUntil: futureIso, email: 'vip@beosstudio.app' });
  store.users.set(SVIP_UID, { coins: 50, svipUntil: futureIso, email: 'svip@beosstudio.app' });

  const adminToken = await signToken(ADMIN_UID);
  const studentToken = await signToken(STUDENT_UID);
  const vipToken = await signToken(VIP_UID);
  const svipToken = await signToken(SVIP_UID);
  const opts = { store, rateLimiter, jwkProvider, nowMs };
  const env = makeEnv();

  const parsed = parseExamTxt(getSampleExamTxt());
  const examPayload = {
    clientSaveId: 'exam_vip_svip_001',
    title: 'Đề VIP/SVIP 10 coins',
    subject: 'hoahoc',
    category: 'hk1',
    isUnlimitedTime: false,
    durationMinutes: 30,
    allowedRanks: ['VIP', 'SVIP'],
    coinFeeEnabled: true,
    coinFee: 10,
    status: 'draft',
    tn: parsed.tn,
    ds: parsed.ds,
    tln: parsed.tln,
  };

  // Non-admin blocked from creating exam
  const nonAdminRes = await handleExamRequest(
    makeReq('/api/exams/admin/save', { method: 'POST', token: studentToken, body: examPayload }),
    env,
    opts
  );
  assert.equal(nonAdminRes.status, 403);

  // Admin saves draft twice with same clientSaveId -> no duplicate!
  const save1 = await handleExamRequest(
    makeReq('/api/exams/admin/save', { method: 'POST', token: adminToken, body: examPayload }),
    env,
    opts
  );
  assert.equal(save1.status, 200);
  const save1Json = await save1.json();
  assert.equal(save1Json.exam.id, 'exam_vip_svip_001');

  const save2 = await handleExamRequest(
    makeReq('/api/exams/admin/save', { method: 'POST', token: adminToken, body: examPayload }),
    env,
    opts
  );
  const save2Json = await save2.json();
  assert.equal(save2Json.exam.id, 'exam_vip_svip_001');
  assert.equal(store.exams.size, 1);

  // Draft hidden from public list
  const pubBefore = await (await handleExamRequest(makeReq('/api/exams/published'), env, opts)).json();
  assert.equal(pubBefore.exams.length, 0);

  // Publish exam
  const pubRes = await handleExamRequest(
    makeReq('/api/exams/admin/publish', {
      method: 'POST',
      token: adminToken,
      body: { examId: 'exam_vip_svip_001', status: 'published' },
    }),
    env,
    opts
  );
  assert.equal(pubRes.status, 200);

  const pubAfter = await (await handleExamRequest(makeReq('/api/exams/published?subject=hoahoc&category=hk1'), env, opts)).json();
  assert.equal(pubAfter.exams.length, 1);
  assert.equal('tn' in pubAfter.exams[0], false); // no answers/questions leaked in list!

  // STUDENT tries to spoof rank & fee in POST /api/exams/enter -> backend rejects 403!
  const stuEnter = await handleExamRequest(
    makeReq('/api/exams/enter', {
      method: 'POST',
      token: studentToken,
      body: { examId: 'exam_vip_svip_001', rank: 'SVIP', fee: 0, requestId: 'req_stu_spoof_01' },
    }),
    env,
    opts
  );
  assert.equal(stuEnter.status, 403);
  assert.equal((await stuEnter.json()).code, 'RANK_FORBIDDEN');
  assert.equal(store.users.get(STUDENT_UID).coins, 3); // balance untouched!

  // Insufficient balance test: create paid STUDENT exam costing 10 coins
  await handleExamRequest(
    makeReq('/api/exams/admin/save', {
      method: 'POST',
      token: adminToken,
      body: {
        ...examPayload,
        clientSaveId: 'exam_all_paid_001',
        allowedRanks: ['STUDENT', 'VIP', 'SVIP'],
        status: 'published',
      },
    }),
    env,
    opts
  );
  const stuPoor = await handleExamRequest(
    makeReq('/api/exams/enter', {
      method: 'POST',
      token: studentToken,
      body: { examId: 'exam_all_paid_001', fee: 0, requestId: 'req_stu_poor_01' },
    }),
    env,
    opts
  );
  assert.equal(stuPoor.status, 400);
  assert.equal((await stuPoor.json()).code, 'INSUFFICIENT_COINS');
  assert.equal(store.users.get(STUDENT_UID).coins, 3);

  // VIP enters paid exam concurrently with same requestId -> charged ONLY ONCE (25 -> 15)!
  const [vipR1, vipR2] = await Promise.all([
    handleExamRequest(
      makeReq('/api/exams/enter', {
        method: 'POST',
        token: vipToken,
        body: { examId: 'exam_vip_svip_001', fee: 0, requestId: 'req_vip_idem_001' },
      }),
      env,
      opts
    ),
    handleExamRequest(
      makeReq('/api/exams/enter', {
        method: 'POST',
        token: vipToken,
        body: { examId: 'exam_vip_svip_001', fee: 0, requestId: 'req_vip_idem_001' },
      }),
      env,
      opts
    ),
  ]);
  assert.equal(vipR1.status, 200);
  assert.equal(vipR2.status, 200);
  const vipJ1 = await vipR1.json();
  assert.equal('answer' in vipJ1.questions.tn[0], false); // answers stripped before submit!
  assert.equal(store.users.get(VIP_UID).coins, 15);
  assert.equal(store.transactions.filter((t) => t.uid === VIP_UID).length, 1);

  // Reloading/re-entering with a DIFFERENT requestId while session is active still doesn't double-charge!
  const vipResume = await handleExamRequest(
    makeReq('/api/exams/enter', {
      method: 'POST',
      token: vipToken,
      body: { examId: 'exam_vip_svip_001', requestId: 'req_vip_reload_002' },
    }),
    env,
    opts
  );
  assert.equal(vipResume.status, 200);
  assert.equal((await vipResume.json()).billing.reused, true);
  assert.equal(store.users.get(VIP_UID).coins, 15);

  // SVIP submits without entering first -> blocked (403 ACCESS_REQUIRED)
  const svipNoAccess = await handleExamRequest(
    makeReq('/api/exams/submit', {
      method: 'POST',
      token: svipToken,
      body: { examId: 'exam_vip_svip_001', answers: {} },
    }),
    env,
    opts
  );
  assert.equal(svipNoAccess.status, 403);

  // VIP submits full correct answers -> 10.0 score + explanations returned!
  const vipSubmit = await handleExamRequest(
    makeReq('/api/exams/submit', {
      method: 'POST',
      token: vipToken,
      body: {
        examId: 'exam_vip_svip_001',
        durationSeconds: 180,
        answers: {
          tn: { [parsed.tn[0].id]: 'C', [parsed.tn[1].id]: 'B' },
          ds: { [parsed.ds[0].id]: [true, false, true, false] },
          tln: { [parsed.tln[0].id]: '5', [parsed.tln[1].id]: '10' },
        },
      },
    }),
    env,
    opts
  );
  assert.equal(vipSubmit.status, 200);
  const graded = await vipSubmit.json();
  assert.equal(graded.grading.scoreOutOf10, 10);
  assert.equal(graded.grading.counts.tnCorrect, 2);
  assert.equal(graded.grading.counts.dsPerfectCount, 1);
  assert.equal(graded.grading.counts.tlnCorrect, 2);
  assert.ok(typeof graded.resultId === 'string' && graded.resultId.startsWith('custom_exam_vip_svip_001_'));
  const savedResult = store.results.get(`${VIP_UID}__${graded.resultId}`);
  assert.equal(savedResult.totalScore, 10);
  assert.equal(savedResult.timeSpentSeconds, 180);

  // Re-submitting the same already-submitted attempt is blocked (409 ALREADY_SUBMITTED)
  const vipReplay = await handleExamRequest(
    makeReq('/api/exams/submit', {
      method: 'POST',
      token: vipToken,
      body: { examId: 'exam_vip_svip_001', answers: {} },
    }),
    env,
    opts
  );
  assert.equal(vipReplay.status, 409);
  assert.equal((await vipReplay.json()).code, 'ALREADY_SUBMITTED');

  // Admin can inspect coin transactions ledger
  const ledgerRes = await handleExamRequest(
    makeReq('/api/exams/admin/transactions', { token: adminToken }),
    env,
    opts
  );
  assert.equal(ledgerRes.status, 200);
  const ledger = await ledgerRes.json();
  assert.equal(ledger.transactions.length, 1);
  assert.equal(ledger.transactions[0].amount, 10);
  assert.equal(ledger.transactions[0].balanceBefore, 25);
  assert.equal(ledger.transactions[0].balanceAfter, 15);
});
