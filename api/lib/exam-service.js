/**
 * BEOs Study — Web-standard HTTP Handler for /api/exams/*
 * Shared across Node.js Express (server.js) and Cloudflare Workers (api/worker.js).
 */

import { verifyFirebaseIdToken, AuthError } from './firebase-auth.js';
import {
  FirestoreRestStore,
  StoreError,
  resolveVipState,
  resolveSvipState,
  resolveAccountRole,
} from './firestore.js';
import { defaultRateLimiter } from './rate-limit.js';
import {
  EXAM_SUBJECTS,
  EXAM_CATEGORIES,
  EXAM_RANKS,
  parseExamTxt,
  normalizeExamPayload,
  checkExamRankEligibility,
  buildPublicExamQuestions,
  gradeExamSubmission,
} from './exam-parser.js';

const EXAM_ID_REGEX = /^[a-zA-Z0-9_-]{4,80}$/;

function getCorsHeaders(request) {
  const origin = request.headers.get('origin');
  const reqUrl = new URL(request.url);
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (origin && origin === reqUrl.origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type, X-Device-Id';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
  }
  return headers;
}

function jsonResponse(request, status, payload, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...getCorsHeaders(request),
      ...extraHeaders,
    },
  });
}

function getClientIp(request) {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return 'unknown';
}

function extractBearerToken(request) {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim();
}

function stripQuotes(val) {
  return String(val || '').trim().replace(/^["']+|["']+$/g, '').trim();
}

function getStore(env, options) {
  if (options.store) return options.store;

  let clientEmail = stripQuotes(env.FIREBASE_CLIENT_EMAIL);
  let privateKey = String(env.FIREBASE_PRIVATE_KEY || '').trim();
  let projectId = stripQuotes(env.FIREBASE_PROJECT_ID) || 'beos-34c67';

  if ((!clientEmail || !privateKey) && env.FIREBASE_SERVICE_ACCOUNT) {
    try {
      const parsed =
        typeof env.FIREBASE_SERVICE_ACCOUNT === 'string'
          ? JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)
          : env.FIREBASE_SERVICE_ACCOUNT;
      if (parsed && typeof parsed === 'object') {
        clientEmail = clientEmail || stripQuotes(parsed.client_email);
        privateKey = privateKey || String(parsed.private_key || '').trim();
        projectId = stripQuotes(parsed.project_id) || projectId;
      }
    } catch {
      // Falls through to explicit config error in FirestoreRestStore
    }
  }

  return new FirestoreRestStore({ projectId, clientEmail, privateKey });
}

function getAdminUidSet(env) {
  const combined = [env.ADMIN_UID, env.ADMIN_UIDS]
    .filter((v) => typeof v === 'string')
    .map((v) => stripQuotes(v))
    .filter(Boolean)
    .join(',');
  const set = new Set();
  for (const part of combined.split(',')) {
    const uid = stripQuotes(part);
    if (uid) set.add(uid);
  }
  return set;
}

function isUserAdmin(user, env) {
  if (!user?.uid) return false;
  return getAdminUidSet(env).has(user.uid);
}

function assertAdmin(user, env) {
  const adminUids = getAdminUidSet(env);
  if (adminUids.size === 0) {
    throw new AuthError('Chưa cấu hình biến ADMIN_UID trên máy chủ.', 'ADMIN_NOT_CONFIGURED', 503);
  }
  if (!adminUids.has(user.uid)) {
    throw new AuthError('Chỉ tài khoản có quyền tạo đề (Admin/Teacher) mới được truy cập.', 'FORBIDDEN', 403);
  }
}

async function readJsonBody(request, maxBytes = 14 * 1024 * 1024) {
  const contentLen = Number(request.headers.get('content-length') || 0);
  if (contentLen > maxBytes) {
    return { error: 'Kích thước dữ liệu vượt quá giới hạn cho phép.', status: 413 };
  }
  try {
    const text = await request.text();
    if (text.length > maxBytes) {
      return { error: 'Kích thước dữ liệu vượt quá giới hạn cho phép.', status: 413 };
    }
    if (!text) return { data: {} };
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: 'Nội dung JSON không hợp lệ.', status: 400 };
    }
    return { data: parsed };
  } catch {
    return { error: 'Không thể đọc JSON từ yêu cầu.', status: 400 };
  }
}

function toExamSummary(exam) {
  const stats = exam.stats || {};
  return {
    id: exam.id,
    title: exam.title || '',
    description: exam.description || '',
    subject: exam.subject || '',
    category: exam.category || '',
    isUnlimitedTime: Boolean(exam.isUnlimitedTime),
    durationMinutes: Number(exam.durationMinutes) || 0,
    allowedRanks: Array.isArray(exam.allowedRanks) ? exam.allowedRanks : ['STUDENT', 'VIP', 'SVIP'],
    coinFeeEnabled: Boolean(exam.coinFeeEnabled),
    coinFee: exam.coinFeeEnabled ? Math.max(0, Math.floor(Number(exam.coinFee) || 0)) : 0,
    sourceType: exam.sourceType || 'txt',
    status: exam.status || 'draft',
    tnCount: Number(exam.tnCount ?? stats.tnTotal ?? 0),
    dsCount: Number(exam.dsCount ?? stats.dsTotal ?? 0),
    tlnCount: Number(exam.tlnCount ?? stats.tlnTotal ?? 0),
    stats: {
      tnTotal: Number(stats.tnTotal ?? (Array.isArray(exam.tn) ? exam.tn.length : 0)),
      dsTotal: Number(stats.dsTotal ?? (Array.isArray(exam.ds) ? exam.ds.length : 0)),
      tlnTotal: Number(stats.tlnTotal ?? (Array.isArray(exam.tln) ? exam.tln.length : 0)),
      activeTotal: Number(stats.activeTotal ?? (Number(exam.tnCount || 0) + Number(exam.dsCount || 0) + Number(exam.tlnCount || 0))),
      missingAnswersCount: Number(stats.missingAnswersCount ?? 0),
      aiInferredCount: Number(stats.aiInferredCount ?? 0),
    },
    createdAt: exam.createdAt || null,
    updatedAt: exam.updatedAt || null,
    publishedAt: exam.publishedAt || null,
    createdBy: exam.createdBy || null,
  };
}

export async function handleExamRequest(request, env = {}, options = {}) {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, '');
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: getCorsHeaders(request) });
  }

  const rateLimiter = options.rateLimiter || defaultRateLimiter;
  const nowMs = typeof options.nowMs === 'number' ? options.nowMs : Date.now();
  const projectId = stripQuotes(env.FIREBASE_PROJECT_ID) || 'beos-34c67';
  const ip = getClientIp(request);

  const ipCheck = rateLimiter.check(`exam_ip:${ip}`, 90, 60_000, nowMs);
  if (!ipCheck.allowed) {
    return jsonResponse(
      request,
      429,
      { ok: false, code: 'RATE_LIMITED', error: 'Bạn gửi yêu cầu quá nhanh, vui lòng thử lại sau.' },
      { 'Retry-After': String(ipCheck.retryAfterSec) }
    );
  }

  try {
    const store = getStore(env, options);

    // --- Public Metadata: GET /api/exams/config ---
    if (pathname === '/api/exams/config' && method === 'GET') {
      return jsonResponse(request, 200, {
        ok: true,
        subjects: EXAM_SUBJECTS,
        categories: EXAM_CATEGORIES,
        ranks: EXAM_RANKS,
        pdfEnabled: Boolean(String(env.GEMINI_API_KEY || '').trim()),
      });
    }

    // --- Public Catalog: GET /api/exams/published (NO answers/explanations leaked!) ---
    if (pathname === '/api/exams/published' && method === 'GET') {
      const subjectFilter = (url.searchParams.get('subject') || '').trim().toLowerCase();
      const categoryFilter = (url.searchParams.get('category') || '').trim().toLowerCase();
      const all = await store.listCustomExams();
      const published = all
        .filter((e) => e.status === 'published')
        .filter((e) => (!subjectFilter || e.subject === subjectFilter))
        .filter((e) => (!categoryFilter || e.category === categoryFilter))
        .map(toExamSummary);

      return jsonResponse(request, 200, {
        ok: true,
        exams: published,
      });
    }

    // All remaining endpoints require a verified Firebase ID token
    const token = extractBearerToken(request);
    if (!token) {
      return jsonResponse(request, 401, {
        ok: false,
        code: 'MISSING_TOKEN',
        error: 'Vui lòng đăng nhập để tiếp tục.',
      });
    }

    const user = await verifyFirebaseIdToken(token, projectId, {
      jwkProvider: options.jwkProvider,
      nowMs,
    });
    const isAdmin = isUserAdmin(user, env);

    // --- Authenticated Learner Detail: GET /api/exams/detail?id=... ---
    if (pathname === '/api/exams/detail' && method === 'GET') {
      const examId = (url.searchParams.get('id') || '').trim();
      if (!EXAM_ID_REGEX.test(examId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_EXAM_ID', error: 'Mã đề thi không hợp lệ.' });
      }
      const exam = await store.getCustomExam(examId);
      if (!exam) {
        return jsonResponse(request, 404, { ok: false, code: 'EXAM_NOT_FOUND', error: 'Không tìm thấy đề thi.' });
      }
      if (exam.status !== 'published' && !isAdmin) {
        return jsonResponse(request, 403, { ok: false, code: 'EXAM_NOT_PUBLISHED', error: 'Đề thi này chưa được xuất bản.' });
      }

      const userProfile = await store.getUserProfile(user.uid);
      const coins = Number.isFinite(Number(userProfile?.coins)) ? Number(userProfile.coins) : 0;
      const vipState = resolveVipState(userProfile?.vipUntil, nowMs);
      const svipState = resolveSvipState(userProfile?.svipUntil, nowMs);
      const accountRole = resolveAccountRole({ isAdmin, isVip: vipState.isVip, isSvip: svipState.isSvip });
      const eligibility = checkExamRankEligibility(exam, {
        isAdmin,
        isVip: vipState.isVip,
        isSvip: svipState.isSvip,
      });
      const existingAccess = await store.getCustomExamAccess(user.uid, examId);
      const hasActiveAccess = existingAccess?.status === 'active';
      const requiredFee = isAdmin || hasActiveAccess || !exam.coinFeeEnabled
        ? 0
        : Math.max(0, Math.floor(Number(exam.coinFee) || 0));

      return jsonResponse(request, 200, {
        ok: true,
        exam: toExamSummary(exam),
        user: {
          uid: user.uid,
          coins,
          isAdmin,
          isVip: vipState.isVip,
          isSvip: svipState.isSvip,
          accountRole,
          effectiveRank: eligibility.effectiveRank,
        },
        access: {
          eligible: eligibility.allowed,
          reason: eligibility.reason,
          hasActiveAccess,
          requiredFee,
          canAfford: coins >= requiredFee,
          previousScore: existingAccess?.scoreOutOf10 ?? null,
        },
        // If user already holds an active pass, return answer-stripped questions to resume cleanly!
        questions: hasActiveAccess ? buildPublicExamQuestions(exam) : null,
      });
    }

    // --- Authenticated Learner Enter Exam (Backend Rank Check + Atomic Coin Deduction): POST /api/exams/enter ---
    if (pathname === '/api/exams/enter' && method === 'POST') {
      const parsed = await readJsonBody(request, 64 * 1024);
      if (parsed.error) {
        return jsonResponse(request, parsed.status, { ok: false, code: 'INVALID_BODY', error: parsed.error });
      }
      const examId = String(parsed.data.examId || '').trim();
      const requestId = typeof parsed.data.requestId === 'string' ? parsed.data.requestId.trim() : null;
      if (!EXAM_ID_REGEX.test(examId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_EXAM_ID', error: 'Mã đề thi không hợp lệ.' });
      }

      // Notice: We intentionally IGNORE any client-supplied fee, coins, or rank fields!
      const txResult = await store.enterCustomExamTransaction({
        uid: user.uid,
        examId,
        isAdmin,
        requestId,
        nowMs,
      });

      return jsonResponse(request, 200, {
        ok: true,
        accessId: txResult.accessId,
        exam: toExamSummary(txResult.exam),
        questions: buildPublicExamQuestions(txResult.exam),
        billing: {
          status: txResult.status,
          fee: txResult.fee,
          charged: txResult.charged,
          reused: txResult.reused,
          coins: txResult.coins,
          effectiveRank: txResult.effectiveRank,
        },
      });
    }

    // --- Authenticated Learner Submit Exam (Server-side grading): POST /api/exams/submit ---
    if (pathname === '/api/exams/submit' && method === 'POST') {
      const parsed = await readJsonBody(request, 256 * 1024);
      if (parsed.error) {
        return jsonResponse(request, parsed.status, { ok: false, code: 'INVALID_BODY', error: parsed.error });
      }
      const examId = String(parsed.data.examId || '').trim();
      if (!EXAM_ID_REGEX.test(examId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_EXAM_ID', error: 'Mã đề thi không hợp lệ.' });
      }
      const exam = await store.getCustomExam(examId);
      if (!exam) {
        return jsonResponse(request, 404, { ok: false, code: 'EXAM_NOT_FOUND', error: 'Không tìm thấy đề thi.' });
      }

      // Verify caller has an active (unsubmitted) access pass (or is admin) so unpaid users can't scrape answers
      // and already-submitted attempts cannot be replayed to create duplicate exam_results.
      let access = null;
      if (!isAdmin) {
        access = await store.getCustomExamAccess(user.uid, examId);
        if (!access) {
          return jsonResponse(request, 403, {
            ok: false,
            code: 'ACCESS_REQUIRED',
            error: 'Bạn cần xác nhận vào làm bài trước khi nộp bài.',
          });
        }
        if (access.status === 'submitted') {
          return jsonResponse(request, 409, {
            ok: false,
            code: 'ALREADY_SUBMITTED',
            error: 'Lượt làm bài này đã được nộp trước đó.',
          });
        }
      }

      const grading = gradeExamSubmission(exam, parsed.data.answers || {});
      const nowIso = new Date(nowMs).toISOString();
      const durationSeconds = Math.max(0, Math.floor(Number(parsed.data.durationSeconds) || 0));
      const resultId = access?.txId
        ? `custom_${examId}_${access.txId}`
        : `custom_${examId}_${nowMs}`;

      await Promise.allSettled([
        store.markCustomExamAccessSubmitted({
          uid: user.uid,
          examId,
          scoreOutOf10: grading.scoreOutOf10,
          nowMs,
        }),
        store.saveCustomExamResult(user.uid, resultId, {
          type: 'custom_exam',
          examId,
          examTitle: exam.title || '',
          subject: exam.subject || '',
          category: exam.category || '',
          // Mirror legacy Settings stats field names (public/settings-ui.js)
          totalScore: grading.scoreOutOf10,
          timeSpentSeconds: durationSeconds,
          scoreOutOf10: grading.scoreOutOf10,
          earnedPoints: grading.earnedPoints,
          maxPoints: grading.maxPoints,
          counts: grading.counts,
          durationSeconds,
          submittedAt: nowIso,
        }),
      ]);

      return jsonResponse(request, 200, {
        ok: true,
        examId,
        resultId,
        grading,
        submittedAt: nowIso,
      });
    }

    // --- All /api/exams/admin/* routes require ADMIN_UID authorization ---
    if (pathname.startsWith('/api/exams/admin/')) {
      assertAdmin(user, env);
    }

    // GET /api/exams/admin/list
    if (pathname === '/api/exams/admin/list' && method === 'GET') {
      const exams = await store.listCustomExams();
      const summaries = exams.map(toExamSummary);
      const stats = {
        total: summaries.length,
        published: summaries.filter((e) => e.status === 'published').length,
        draft: summaries.filter((e) => e.status === 'draft').length,
        paid: summaries.filter((e) => e.coinFeeEnabled && e.coinFee > 0).length,
      };
      return jsonResponse(request, 200, { ok: true, exams: summaries, stats });
    }

    // GET /api/exams/admin/get?id=...
    if (pathname === '/api/exams/admin/get' && method === 'GET') {
      const examId = (url.searchParams.get('id') || '').trim();
      if (!EXAM_ID_REGEX.test(examId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_EXAM_ID', error: 'Mã đề thi không hợp lệ.' });
      }
      const exam = await store.getCustomExam(examId);
      if (!exam) {
        return jsonResponse(request, 404, { ok: false, code: 'EXAM_NOT_FOUND', error: 'Không tìm thấy đề thi.' });
      }
      return jsonResponse(request, 200, { ok: true, exam });
    }

    // POST /api/exams/admin/parse-txt
    if (pathname === '/api/exams/admin/parse-txt' && method === 'POST') {
      const parsed = await readJsonBody(request, 2 * 1024 * 1024);
      if (parsed.error) {
        return jsonResponse(request, parsed.status, { ok: false, code: 'INVALID_BODY', error: parsed.error });
      }
      const rawText = typeof parsed.data.text === 'string' ? parsed.data.text : '';
      const result = parseExamTxt(rawText);
      return jsonResponse(request, 200, {
        ok: true,
        valid: result.ok,
        parsed: result,
      });
    }

    // POST /api/exams/admin/parse-pdf
    if (pathname === '/api/exams/admin/parse-pdf' && method === 'POST') {
      const parsed = await readJsonBody(request, 14 * 1024 * 1024);
      if (parsed.error) {
        return jsonResponse(request, parsed.status, { ok: false, code: 'INVALID_BODY', error: parsed.error });
      }

      const pdfParserFn = options.pdfParser;
      const allowAiInference = Boolean(parsed.data.allowAiInference);
      const extractedTextHint = typeof parsed.data.extractedTextHint === 'string' ? parsed.data.extractedTextHint : '';
      const mode = parsed.data.mode === 'ocr' ? 'ocr' : 'auto';

      try {
        let pdfResult;
        if (typeof pdfParserFn === 'function') {
          pdfResult = await pdfParserFn({
            pdfBase64: parsed.data.pdfBase64,
            env,
            allowAiInference,
            extractedTextHint,
            mode,
          });
        } else {
          const { parsePdfWithGemini } = await import('./pdf-gemini.js');
          pdfResult = await parsePdfWithGemini({
            pdfBase64: parsed.data.pdfBase64,
            env,
            allowAiInference,
            extractedTextHint,
            mode,
          });
        }
        return jsonResponse(request, 200, { ok: true, parsed: pdfResult });
      } catch (err) {
        const status = Number(err?.status) || 502;
        const code = err?.code || 'PDF_PARSE_ERROR';
        const message = err?.message || 'Không thể phân tích file PDF.';
        return jsonResponse(request, status, { ok: false, code, error: message });
      }
    }

    // POST /api/exams/admin/save (create draft/published OR update existing; idempotent via clientSaveId)
    if (pathname === '/api/exams/admin/save' && method === 'POST') {
      const parsed = await readJsonBody(request, 950 * 1024);
      if (parsed.error) {
        return jsonResponse(request, parsed.status, { ok: false, code: 'INVALID_BODY', error: parsed.error });
      }
      const body = parsed.data;
      const rawId = typeof body.id === 'string' ? body.id.trim() : '';
      const clientSaveId = typeof body.clientSaveId === 'string' && EXAM_ID_REGEX.test(body.clientSaveId.trim())
        ? body.clientSaveId.trim()
        : null;

      if (rawId && !EXAM_ID_REGEX.test(rawId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_EXAM_ID', error: 'Mã đề thi không hợp lệ.' });
      }

      const wantPublish = body.status === 'published';
      const normalized = normalizeExamPayload(body, { requireComplete: wantPublish });
      if (normalized.error) {
        return jsonResponse(request, 400, { ok: false, code: normalized.code, error: normalized.error });
      }

      const nowIso = new Date(nowMs).toISOString();
      const examId = rawId || clientSaveId || `exam_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      const existing = await store.getCustomExam(examId);
      const isCreate = !existing;

      const docData = {
        ...normalized.data,
        id: examId,
        createdAt: existing?.createdAt || nowIso,
        createdBy: existing?.createdBy || user.uid,
        updatedAt: nowIso,
        updatedBy: user.uid,
        publishedAt: wantPublish ? (existing?.publishedAt || nowIso) : (existing?.publishedAt || null),
      };

      const saved = await store.saveCustomExam({ examId, data: docData, isCreate });
      return jsonResponse(request, 200, {
        ok: true,
        exam: saved.exam,
        summary: toExamSummary(saved.exam),
        duplicatePrevented: saved.duplicatePrevented,
      });
    }

    // POST /api/exams/admin/publish
    if (pathname === '/api/exams/admin/publish' && method === 'POST') {
      const parsed = await readJsonBody(request, 32 * 1024);
      if (parsed.error) {
        return jsonResponse(request, parsed.status, { ok: false, code: 'INVALID_BODY', error: parsed.error });
      }
      const examId = String(parsed.data.examId || '').trim();
      const nextStatus = parsed.data.status === 'draft' ? 'draft' : 'published';
      if (!EXAM_ID_REGEX.test(examId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_EXAM_ID', error: 'Mã đề thi không hợp lệ.' });
      }
      const existing = await store.getCustomExam(examId);
      if (!existing) {
        return jsonResponse(request, 404, { ok: false, code: 'EXAM_NOT_FOUND', error: 'Không tìm thấy đề thi.' });
      }
      const nowIso = new Date(nowMs).toISOString();
      const updated = {
        ...existing,
        status: nextStatus,
        publishedAt: nextStatus === 'published' ? (existing.publishedAt || nowIso) : existing.publishedAt || null,
        updatedAt: nowIso,
        updatedBy: user.uid,
      };
      const saved = await store.saveCustomExam({ examId, data: updated, isCreate: false });
      return jsonResponse(request, 200, { ok: true, exam: toExamSummary(saved.exam) });
    }

    // POST /api/exams/admin/delete
    if (pathname === '/api/exams/admin/delete' && method === 'POST') {
      const parsed = await readJsonBody(request, 16 * 1024);
      if (parsed.error) {
        return jsonResponse(request, parsed.status, { ok: false, code: 'INVALID_BODY', error: parsed.error });
      }
      const examId = String(parsed.data.examId || '').trim();
      if (!EXAM_ID_REGEX.test(examId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_EXAM_ID', error: 'Mã đề thi không hợp lệ.' });
      }
      await store.deleteCustomExam(examId);
      return jsonResponse(request, 200, { ok: true, deleted: true, id: examId });
    }

    // GET /api/exams/admin/transactions
    if (pathname === '/api/exams/admin/transactions' && method === 'GET') {
      const limit = Number(url.searchParams.get('limit')) || 100;
      const transactions = await store.listCoinTransactions(limit);
      return jsonResponse(request, 200, { ok: true, transactions });
    }

    return jsonResponse(request, 404, { ok: false, code: 'NOT_FOUND', error: 'Endpoint không tồn tại.' });
  } catch (err) {
    if (err instanceof AuthError || err instanceof StoreError) {
      return jsonResponse(request, err.status, {
        ok: false,
        code: err.code,
        error: err.message,
      });
    }
    console.error('Exam API error:', err?.message || err);
    return jsonResponse(request, 500, {
      ok: false,
      code: 'INTERNAL_ERROR',
      error: 'Có lỗi xảy ra trên máy chủ, vui lòng thử lại sau.',
    });
  }
}
