import { verifyFirebaseIdToken, AuthError } from './firebase-auth.js';
import {
  FirestoreRestStore,
  StoreError,
  VIP_PLANS,
  resolveVipState,
  resolveSvipState,
  resolveAccountRole,
} from './firestore.js';
import { defaultRateLimiter } from './rate-limit.js';

const CODE_REGEX = /^[A-Z0-9_-]{3,32}$/;

export function normalizeGiftcode(raw) {
  return String(raw || '').trim().toUpperCase();
}

export async function hashGiftcode(normalizedCode) {
  const bytes = new TextEncoder().encode(normalizedCode);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getCorsHeaders(request) {
  const origin = request.headers.get('origin');
  const reqUrl = new URL(request.url);
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  // Only allow same-origin requests (never wildcard '*' on authenticated endpoints)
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

const DEVICE_ID_REGEX = /^[a-zA-Z0-9_-]{16,64}$/;

function getClientIp(request) {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return 'unknown';
}

function getDeviceId(request) {
  const raw = (request.headers.get('x-device-id') || '').trim();
  return DEVICE_ID_REGEX.test(raw) ? raw : null;
}

async function hashGuardKey(value) {
  if (!value) return null;
  const bytes = new TextEncoder().encode(`beos_guard:${value}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

function extractBearerToken(request) {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim();
}

async function readJsonBody(request) {
  try {
    const text = await request.text();
    if (!text) return {};
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function computeStatus(codeDoc, nowMs) {
  if (codeDoc.active !== true) return 'locked';
  if (codeDoc.expiresAt) {
    const expMs = Date.parse(codeDoc.expiresAt);
    if (Number.isFinite(expMs) && expMs <= nowMs) return 'expired';
  }
  const used = Number(codeDoc.usedCount) || 0;
  const maxUses =
    codeDoc.type === 'personal'
      ? 1
      : codeDoc.maxUses === null || codeDoc.maxUses === undefined
        ? null
        : Number(codeDoc.maxUses);
  if (maxUses !== null && used >= maxUses) return 'exhausted';
  return 'active';
}

function parseOptionalExpiresAt(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw !== 'string') return undefined;
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return undefined;
  return new Date(ms).toISOString();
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
      // Invalid JSON will fall through to clear configuration error
    }
  }

  return new FirestoreRestStore({
    projectId,
    clientEmail,
    privateKey,
  });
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

function assertAdmin(user, env) {
  const adminUids = getAdminUidSet(env);
  if (adminUids.size === 0) {
    throw new AuthError('Chưa cấu hình biến ADMIN_UID trên máy chủ.', 'ADMIN_NOT_CONFIGURED', 503);
  }
  if (!adminUids.has(user.uid)) {
    throw new AuthError('Bạn không có quyền truy cập chức năng quản trị.', 'FORBIDDEN', 403);
  }
}

/**
 * Main Web-standard HTTP handler for /api/giftcode/* routes.
 * Shared across Cloudflare Workers and local Node.js Express server.
 */
export async function handleGiftcodeRequest(request, env = {}, options = {}) {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, '');
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: getCorsHeaders(request) });
  }

  const rateLimiter = options.rateLimiter || defaultRateLimiter;
  const nowMs = typeof options.nowMs === 'number' ? options.nowMs : Date.now();
  const projectId = env.FIREBASE_PROJECT_ID || 'beos-34c67';
  const ip = getClientIp(request);

  // Enforce IP-level rate limit early
  const ipCheck = rateLimiter.check(`ip:${ip}`, 60, 60_000, nowMs);
  if (!ipCheck.allowed) {
    return jsonResponse(
      request,
      429,
      { ok: false, code: 'RATE_LIMITED', error: 'Bạn gửi yêu cầu quá nhanh, vui lòng thử lại sau.' },
      { 'Retry-After': String(ipCheck.retryAfterSec) }
    );
  }

  try {
    // Public read-only endpoint for published question bank overrides (never exposes admin UID)
    if (pathname === '/api/giftcode/questions/overrides' && method === 'GET') {
      const allowedSubjects = new Set(['lichsu_hk1', 'tinhoc_hk1', 'toan_ontap', 'vatly_ontap', 'sinhhoc_hk1', 'tienganh_hk1']);
      const rawSubject = (url.searchParams.get('subject') || '').trim();
      if (rawSubject && !allowedSubjects.has(rawSubject)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_SUBJECT', error: 'Môn học không hợp lệ.' });
      }
      const storePublic = getStore(env, options);
      const list = await storePublic.listQuestionOverrides(rawSubject || null);
      const overrides = list.map((ov) => ({
        subject: ov.subject,
        section: ov.section,
        questionId: ov.questionId,
        action: ov.action === 'delete' ? 'delete' : 'upsert',
        isCustom: Boolean(ov.isCustom),
        data: ov.action === 'delete' ? null : ov.data || null,
        updatedAt: ov.updatedAt || null,
      }));
      return jsonResponse(request, 200, { ok: true, overrides });
    }

    // 1. Authenticate user via Firebase ID Token
    const idToken = extractBearerToken(request);
    const user = await verifyFirebaseIdToken(idToken, projectId, {
      jwkProvider: options.jwkProvider,
      nowSeconds: typeof options.nowMs === 'number' ? Math.floor(options.nowMs / 1000) : undefined,
    });

    const store = getStore(env, options);

    // --- POST /api/giftcode/redeem ---
    if (pathname === '/api/giftcode/redeem' && method === 'POST') {
      const uidRate = rateLimiter.check(`redeem:uid:${user.uid}`, 10, 60_000, nowMs);
      if (!uidRate.allowed) {
        return jsonResponse(
          request,
          429,
          { ok: false, code: 'RATE_LIMITED', error: 'Bạn thử nhập mã quá nhiều lần, vui lòng đợi ít phút.' },
          { 'Retry-After': String(uidRate.retryAfterSec) }
        );
      }

      const body = await readJsonBody(request);
      if (!body) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_BODY', error: 'Dữ liệu gửi lên không hợp lệ.' });
      }

      const normalizedCode = normalizeGiftcode(body.code);
      if (!CODE_REGEX.test(normalizedCode)) {
        return jsonResponse(request, 400, {
          ok: false,
          code: 'INVALID_CODE_FORMAT',
          error: 'Mã Giftcode chỉ gồm chữ, số, dấu gạch ngang hoặc gạch dưới (3–32 ký tự).',
        });
      }

      const codeId = await hashGiftcode(normalizedCode);
      const result = await store.redeemGiftcodeTransaction({
        codeId,
        normalizedCode,
        uid: user.uid,
        userEmail: user.email,
        nowMs,
      });
      const isAdmin = getAdminUidSet(env).has(user.uid);
      const isVip = Boolean(result.isVip);
      const isSvip = Boolean(result.isSvip);
      const accountRole = resolveAccountRole({ isAdmin, isVip, isSvip });

      return jsonResponse(request, 200, {
        ok: true,
        ...result,
        isAdmin,
        isVip,
        isSvip,
        accountRole,
      });
    }

    // --- GET /api/giftcode/balance --- (initializes new users with 0 coins and returns current balance)
    if (pathname === '/api/giftcode/balance' && method === 'GET') {
      const ipHash = ip !== 'unknown' ? await hashGuardKey(ip) : null;
      const deviceId = getDeviceId(request);
      const deviceHash = deviceId ? await hashGuardKey(deviceId) : null;
      const init = await store.ensureUserInitialized({
        uid: user.uid,
        userEmail: user.email,
        ipHash,
        deviceHash,
        nowMs,
      });
      const vipState = resolveVipState(init.vipUntil, nowMs);
      const svipState = resolveSvipState(init.svipUntil, nowMs);
      return jsonResponse(request, 200, {
        ok: true,
        coins: init.coins,
        vipUntil: vipState.vipUntil,
        isVip: vipState.isVip,
        svipUntil: svipState.svipUntil,
        isSvip: svipState.isSvip,
        isNewUser: Boolean(init.isNewUser || init.created),
        starterBonusGranted: Boolean(init.starterBonusGranted),
        starterBonusReason: init.starterBonusReason || null,
      });
    }

    // --- GET /api/giftcode/me --- (returns verified uid, Admin/VIP/role metadata, initialized balance, and optional pending refund)
    if (pathname === '/api/giftcode/me' && method === 'GET') {
      const adminUids = getAdminUidSet(env);
      const isAdmin = adminUids.has(user.uid);
      const ipHash = ip !== 'unknown' ? await hashGuardKey(ip) : null;
      const deviceId = getDeviceId(request);
      const deviceHash = deviceId ? await hashGuardKey(deviceId) : null;
      const init = await store.ensureUserInitialized({
        uid: user.uid,
        userEmail: user.email,
        ipHash,
        deviceHash,
        nowMs,
      });

      let coins = init.coins;
      let refundedCoins = 0;
      if (url.searchParams.get('refundPending') === '1') {
        const refundRes = await store.refundExamTransaction({
          uid: user.uid,
          nowMs,
          silentIfNone: true,
        });
        if (refundRes.refunded) {
          coins = refundRes.coins;
          refundedCoins = refundRes.refundedCoins;
        }
      }

      const vipState = resolveVipState(init.vipUntil, nowMs);
      const svipState = resolveSvipState(init.svipUntil, nowMs);
      const accountRole = resolveAccountRole({ isAdmin, isVip: vipState.isVip, isSvip: svipState.isSvip });

      return jsonResponse(request, 200, {
        ok: true,
        uid: user.uid,
        isAdmin,
        isVip: vipState.isVip,
        vipUntil: vipState.vipUntil,
        isSvip: svipState.isSvip,
        svipUntil: svipState.svipUntil,
        accountRole,
        coins,
        refundedCoins,
        isNewUser: Boolean(init.isNewUser || init.created),
        starterBonusGranted: Boolean(init.starterBonusGranted),
        starterBonusReason: init.starterBonusReason || null,
      });
    }

    // --- POST /api/giftcode/exchange-vip --- (atomically deducts coins for a server-defined VIP package)
    if (pathname === '/api/giftcode/exchange-vip' && method === 'POST') {
      const uidRate = rateLimiter.check(`vip:uid:${user.uid}`, 10, 60_000, nowMs);
      if (!uidRate.allowed) {
        return jsonResponse(
          request,
          429,
          { ok: false, code: 'RATE_LIMITED', error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
          { 'Retry-After': String(uidRate.retryAfterSec) }
        );
      }

      const body = await readJsonBody(request);
      if (!body || typeof body.planId !== 'string' || !Object.prototype.hasOwnProperty.call(VIP_PLANS, body.planId.trim())) {
        return jsonResponse(request, 400, {
          ok: false,
          code: 'INVALID_VIP_PLAN',
          error: 'Gói VIP không hợp lệ.',
        });
      }

      const planId = body.planId.trim();
      const result = await store.exchangeCoinsForVipTransaction({
        uid: user.uid,
        planId,
        nowMs,
      });
      const isAdmin = getAdminUidSet(env).has(user.uid);
      const isSvip = Boolean(result.isSvip);
      const accountRole = resolveAccountRole({ isAdmin, isVip: true, isSvip });

      return jsonResponse(request, 200, {
        ok: true,
        ...result,
        isAdmin,
        isSvip,
        accountRole,
      });
    }

    // --- POST /api/giftcode/cancel-vip --- (atomically removes active VIP without refunding coins)
    if (pathname === '/api/giftcode/cancel-vip' && method === 'POST') {
      const uidRate = rateLimiter.check(`vip-cancel:uid:${user.uid}`, 10, 60_000, nowMs);
      if (!uidRate.allowed) {
        return jsonResponse(
          request,
          429,
          { ok: false, code: 'RATE_LIMITED', error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
          { 'Retry-After': String(uidRate.retryAfterSec) }
        );
      }

      const result = await store.cancelVipTransaction({
        uid: user.uid,
        nowMs,
      });
      const isAdmin = getAdminUidSet(env).has(user.uid);
      const isSvip = Boolean(result.isSvip);
      const accountRole = resolveAccountRole({ isAdmin, isVip: false, isSvip });

      return jsonResponse(request, 200, {
        ok: true,
        ...result,
        isAdmin,
        isSvip,
        accountRole,
      });
    }

    // --- POST /api/giftcode/delete-account --- (deletes Firestore user profile & subcollections for the authenticated user)
    if (pathname === '/api/giftcode/delete-account' && method === 'POST') {
      const uidRate = rateLimiter.check(`delacct:uid:${user.uid}`, 5, 60_000, nowMs);
      if (!uidRate.allowed) {
        return jsonResponse(
          request,
          429,
          { ok: false, code: 'RATE_LIMITED', error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
          { 'Retry-After': String(uidRate.retryAfterSec) }
        );
      }
      const adminUids = getAdminUidSet(env);
      if (adminUids.has(user.uid)) {
        return jsonResponse(request, 403, {
          ok: false,
          code: 'ADMIN_DELETE_BLOCKED',
          error: 'Không thể tự xoá tài khoản Admin từ giao diện này.',
        });
      }
      const result = await store.deleteUserAccountData(user.uid);
      return jsonResponse(request, 200, {
        ok: true,
        deletedDocs: result.deletedDocs,
      });
    }

    // --- POST /api/giftcode/enter-exam --- (atomically deducts 5 coins and creates a refundable pending ticket)
    if (pathname === '/api/giftcode/enter-exam' && method === 'POST') {
      const uidRate = rateLimiter.check(`exam:uid:${user.uid}`, 20, 60_000, nowMs);
      if (!uidRate.allowed) {
        return jsonResponse(
          request,
          429,
          { ok: false, code: 'RATE_LIMITED', error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
          { 'Retry-After': String(uidRate.retryAfterSec) }
        );
      }

      const body = await readJsonBody(request);
      const allowedSubjects = new Set(['tinhoc_hk1', 'lichsu_hk1', 'toan_ontap', 'vatly_ontap', 'sinhhoc_hk1', 'tienganh_hk1']);
      if (!body || typeof body.subject !== 'string' || !allowedSubjects.has(body.subject)) {
        return jsonResponse(request, 400, {
          ok: false,
          code: 'INVALID_SUBJECT',
          error: 'Môn ôn tập không hợp lệ.',
        });
      }

      const result = await store.spendCoinsForExamTransaction({
        uid: user.uid,
        subject: body.subject,
        cost: 5,
        nowMs,
      });

      return jsonResponse(request, 200, {
        ok: true,
        subject: body.subject,
        ...result,
      });
    }

    // --- POST /api/giftcode/start-exam --- (locks pending ticket as started, or deducts 5 coins if direct entry)
    if (pathname === '/api/giftcode/start-exam' && method === 'POST') {
      const uidRate = rateLimiter.check(`exam-start:uid:${user.uid}`, 20, 60_000, nowMs);
      if (!uidRate.allowed) {
        return jsonResponse(
          request,
          429,
          { ok: false, code: 'RATE_LIMITED', error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
          { 'Retry-After': String(uidRate.retryAfterSec) }
        );
      }

      const body = await readJsonBody(request);
      const allowedSubjects = new Set(['tinhoc_hk1', 'lichsu_hk1', 'toan_ontap', 'vatly_ontap', 'sinhhoc_hk1', 'tienganh_hk1']);
      if (!body || typeof body.subject !== 'string' || !allowedSubjects.has(body.subject)) {
        return jsonResponse(request, 400, {
          ok: false,
          code: 'INVALID_SUBJECT',
          error: 'Môn ôn tập không hợp lệ.',
        });
      }

      const ticketId =
        typeof body.ticketId === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(body.ticketId.trim())
          ? body.ticketId.trim()
          : null;

      const result = await store.startExamTransaction({
        uid: user.uid,
        subject: body.subject,
        ticketId,
        cost: 5,
        nowMs,
      });

      return jsonResponse(request, 200, {
        ok: true,
        ...result,
      });
    }

    // --- POST /api/giftcode/refund-exam --- (refunds 5 coins if user exits exam menu before starting)
    if (pathname === '/api/giftcode/refund-exam' && method === 'POST') {
      const uidRate = rateLimiter.check(`exam-refund:uid:${user.uid}`, 20, 60_000, nowMs);
      if (!uidRate.allowed) {
        return jsonResponse(
          request,
          429,
          { ok: false, code: 'RATE_LIMITED', error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
          { 'Retry-After': String(uidRate.retryAfterSec) }
        );
      }

      const body = await readJsonBody(request);
      const ticketId =
        body && typeof body.ticketId === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(body.ticketId.trim())
          ? body.ticketId.trim()
          : null;

      const result = await store.refundExamTransaction({
        uid: user.uid,
        ticketId,
        nowMs,
        silentIfNone: Boolean(body && body.silent === true),
      });

      return jsonResponse(request, 200, {
        ok: true,
        ...result,
      });
    }

    // --- POST /api/giftcode/reports/submit --- (any signed-in user can report a question issue)
    if (pathname === '/api/giftcode/reports/submit' && method === 'POST') {
      const uidRate = rateLimiter.check(`report:uid:${user.uid}`, 15, 60_000, nowMs);
      if (!uidRate.allowed) {
        return jsonResponse(
          request,
          429,
          { ok: false, code: 'RATE_LIMITED', error: 'Bạn gửi báo lỗi quá nhanh, vui lòng thử lại sau.' },
          { 'Retry-After': String(uidRate.retryAfterSec) }
        );
      }

      const body = await readJsonBody(request);
      if (!body) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_BODY', error: 'Dữ liệu gửi lên không hợp lệ.' });
      }

      const allowedSubjects = new Set(['lichsu_hk1', 'tinhoc_hk1', 'toan_ontap', 'vatly_ontap', 'sinhhoc_hk1', 'tienganh_hk1']);
      const allowedSections = new Set(['TN', 'DS', 'TLN']);
      const allowedReasons = new Set(['wrong_answer', 'typo', 'formula_image', 'other']);

      const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
      const section = typeof body.section === 'string' ? body.section.trim().toUpperCase() : '';
      const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

      if (!allowedSubjects.has(subject)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_SUBJECT', error: 'Môn học không hợp lệ.' });
      }
      if (!allowedSections.has(section)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_SECTION', error: 'Phần câu hỏi không hợp lệ.' });
      }
      if (!allowedReasons.has(reason)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_REASON', error: 'Vui lòng chọn lý do báo lỗi hợp lệ.' });
      }

      const rawQuestionId = body.questionId === undefined || body.questionId === null ? '' : String(body.questionId).trim();
      const questionId = rawQuestionId.slice(0, 64);
      if (!questionId) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_QUESTION', error: 'Thiếu mã câu hỏi.' });
      }

      const questionNumRaw = Number(body.questionNum);
      const questionNum = Number.isInteger(questionNumRaw) && questionNumRaw > 0 && questionNumRaw <= 999 ? questionNumRaw : null;
      const source = typeof body.source === 'string' ? body.source.trim().slice(0, 120) : '';
      const questionPreview = typeof body.questionPreview === 'string' ? body.questionPreview.trim().slice(0, 320) : '';
      const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';

      if (reason === 'other' && note.length < 3) {
        return jsonResponse(request, 400, { ok: false, code: 'NOTE_REQUIRED', error: 'Vui lòng mô tả ngắn gọn lỗi gặp phải.' });
      }

      const reportId = crypto.randomUUID().replace(/-/g, '');
      const nowIso = new Date(nowMs).toISOString();
      const created = await store.createQuestionReport(reportId, {
        reportId,
        subject,
        section,
        questionId,
        questionNum,
        source,
        questionPreview,
        reason,
        note,
        status: 'pending',
        adminNote: '',
        reporterUid: user.uid,
        reporterEmail: user.email || null,
        createdAt: nowIso,
        updatedAt: nowIso,
        resolvedAt: null,
        resolvedBy: null,
      });

      return jsonResponse(request, 201, {
        ok: true,
        report: {
          id: created.id,
          status: created.status,
          createdAt: created.createdAt,
        },
      });
    }

    // All endpoints below require server-verified Admin UID
    assertAdmin(user, env);

    // --- POST /api/giftcode/create ---
    if (pathname === '/api/giftcode/create' && method === 'POST') {
      const body = await readJsonBody(request);
      if (!body) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_BODY', error: 'Dữ liệu gửi lên không hợp lệ.' });
      }

      const normalizedCode = normalizeGiftcode(body.code);
      if (!CODE_REGEX.test(normalizedCode)) {
        return jsonResponse(request, 400, {
          ok: false,
          code: 'INVALID_CODE_FORMAT',
          error: 'Mã Giftcode phải có 3–32 ký tự (A-Z, 0-9, -, _).',
        });
      }

      const type = body.type === 'personal' ? 'personal' : body.type === 'shared' ? 'shared' : null;
      if (!type) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_TYPE', error: 'Loại Giftcode không hợp lệ.' });
      }

      const rewardType =
        body.rewardType === undefined || body.rewardType === 'coins'
          ? 'coins'
          : body.rewardType === 'vip'
            ? 'vip'
            : body.rewardType === 'svip'
              ? 'svip'
              : null;
      if (!rewardType) {
        return jsonResponse(request, 400, {
          ok: false,
          code: 'INVALID_REWARD_TYPE',
          error: 'Loại phần thưởng Giftcode không hợp lệ.',
        });
      }

      let reward = 0;
      let vipDays = null;

      if (rewardType === 'vip' || rewardType === 'svip') {
        const parsedDays = Number(body.vipDays);
        if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) {
          return jsonResponse(request, 400, {
            ok: false,
            code: 'INVALID_VIP_DAYS',
            error: `Số ngày ${rewardType === 'svip' ? 'SVIP' : 'VIP'} phải là số nguyên từ 1 đến 365.`,
          });
        }
        vipDays = parsedDays;
      } else {
        const parsedReward = Number(body.reward);
        if (!Number.isInteger(parsedReward) || parsedReward < 1 || parsedReward > 1_000_000) {
          return jsonResponse(request, 400, {
            ok: false,
            code: 'INVALID_REWARD',
            error: 'Số Coins thưởng phải là số nguyên từ 1 đến 1.000.000.',
          });
        }
        reward = parsedReward;
      }

      let targetUid = null;
      let maxUses = null;

      if (type === 'personal') {
        targetUid = typeof body.targetUid === 'string' ? body.targetUid.trim() : '';
        if (!targetUid || targetUid.length > 128) {
          return jsonResponse(request, 400, {
            ok: false,
            code: 'INVALID_TARGET_UID',
            error: 'Giftcode cá nhân bắt buộc phải có Firebase UID người nhận.',
          });
        }
        maxUses = 1;
      } else {
        if (body.maxUses !== null && body.maxUses !== undefined && body.maxUses !== '') {
          const parsedMax = Number(body.maxUses);
          if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 1_000_000) {
            return jsonResponse(request, 400, {
              ok: false,
              code: 'INVALID_MAX_USES',
              error: 'Số lượt sử dụng tối đa phải là số nguyên dương.',
            });
          }
          maxUses = parsedMax;
        }
      }

      const expiresAt = parseOptionalExpiresAt(body.expiresAt);
      if (expiresAt === undefined) {
        return jsonResponse(request, 400, {
          ok: false,
          code: 'INVALID_EXPIRES_AT',
          error: 'Thời hạn hết hạn không hợp lệ.',
        });
      }

      const active = body.active === undefined ? true : Boolean(body.active);
      const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';
      const codeId = await hashGiftcode(normalizedCode);
      const nowIso = new Date(nowMs).toISOString();

      const created = await store.createGiftcode(codeId, {
        codeHash: codeId,
        code: normalizedCode,
        type,
        rewardType,
        reward,
        vipDays,
        targetUid,
        maxUses,
        usedCount: 0,
        expiresAt,
        active,
        note,
        createdAt: nowIso,
        updatedAt: nowIso,
        createdBy: user.uid,
      });

      return jsonResponse(request, 201, {
        ok: true,
        giftcode: { ...created, status: computeStatus(created, nowMs) },
      });
    }

    // --- GET /api/giftcode/list ---
    if (pathname === '/api/giftcode/list' && method === 'GET') {
      const search = (url.searchParams.get('search') || '').trim().toUpperCase();
      const typeFilter = url.searchParams.get('type') || 'all';
      const statusFilter = url.searchParams.get('status') || 'all';

      const [codes, redemptions] = await Promise.all([
        store.listGiftcodes(),
        store.listRedemptions(),
      ]);

      const enriched = codes
        .map((c) => ({
          ...c,
          status: computeStatus(c, nowMs),
        }))
        .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));

      const stats = {
        totalCodes: enriched.length,
        activeCodes: enriched.filter((c) => c.status === 'active').length,
        totalRedemptions: redemptions.length,
        totalCoinsDistributed: redemptions.reduce(
          (sum, r) => sum + (r.rewardType === 'vip' || r.rewardType === 'svip' ? 0 : (Number.isFinite(Number(r.reward)) ? Number(r.reward) : 0)),
          0
        ),
        totalVipDaysDistributed: redemptions.reduce(
          (sum, r) => sum + ((r.rewardType === 'vip' || r.rewardType === 'svip') && Number.isFinite(Number(r.vipDays)) ? Number(r.vipDays) : 0),
          0
        ),
      };

      const filtered = enriched.filter((c) => {
        if (typeFilter !== 'all' && c.type !== typeFilter) return false;
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (search) {
          const codeMatch = String(c.code || '').toUpperCase().includes(search);
          const uidMatch = String(c.targetUid || '').toUpperCase().includes(search);
          const noteMatch = String(c.note || '').toUpperCase().includes(search);
          if (!codeMatch && !uidMatch && !noteMatch) return false;
        }
        return true;
      });

      return jsonResponse(request, 200, {
        ok: true,
        stats,
        giftcodes: filtered,
      });
    }

    // --- POST /api/giftcode/update ---
    if (pathname === '/api/giftcode/update' && method === 'POST') {
      const body = await readJsonBody(request);
      if (!body || typeof body.codeId !== 'string' || !body.codeId.trim()) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_BODY', error: 'Thiếu mã định danh Giftcode.' });
      }

      const codeId = body.codeId.trim();
      const existing = await store.getGiftcode(codeId);
      if (!existing) {
        return jsonResponse(request, 404, { ok: false, code: 'CODE_NOT_FOUND', error: 'Không tìm thấy Giftcode.' });
      }

      const patch = { updatedAt: new Date(nowMs).toISOString() };
      const existingRewardType =
        existing.rewardType === 'svip'
          ? 'svip'
          : existing.rewardType === 'vip'
            ? 'vip'
            : 'coins';

      if (existingRewardType === 'vip' || existingRewardType === 'svip') {
        if (body.vipDays !== undefined) {
          const parsedDays = Number(body.vipDays);
          if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) {
            return jsonResponse(request, 400, {
              ok: false,
              code: 'INVALID_VIP_DAYS',
              error: `Số ngày ${existingRewardType === 'svip' ? 'SVIP' : 'VIP'} phải là số nguyên từ 1 đến 365.`,
            });
          }
          patch.vipDays = parsedDays;
        }
      } else if (body.reward !== undefined) {
        const reward = Number(body.reward);
        if (!Number.isInteger(reward) || reward < 1 || reward > 1_000_000) {
          return jsonResponse(request, 400, {
            ok: false,
            code: 'INVALID_REWARD',
            error: 'Số Coins thưởng phải là số nguyên từ 1 đến 1.000.000.',
          });
        }
        patch.reward = reward;
      }

      if (body.maxUses !== undefined && existing.type !== 'personal') {
        if (body.maxUses === null || body.maxUses === '') {
          patch.maxUses = null;
        } else {
          const parsedMax = Number(body.maxUses);
          if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 1_000_000) {
            return jsonResponse(request, 400, {
              ok: false,
              code: 'INVALID_MAX_USES',
              error: 'Số lượt sử dụng tối đa phải là số nguyên dương.',
            });
          }
          if (parsedMax < (Number(existing.usedCount) || 0)) {
            return jsonResponse(request, 400, {
              ok: false,
              code: 'INVALID_MAX_USES',
              error: 'Số lượt tối đa không thể nhỏ hơn số lượt đã sử dụng.',
            });
          }
          patch.maxUses = parsedMax;
        }
      }

      if (body.expiresAt !== undefined) {
        const expiresAt = parseOptionalExpiresAt(body.expiresAt);
        if (expiresAt === undefined) {
          return jsonResponse(request, 400, {
            ok: false,
            code: 'INVALID_EXPIRES_AT',
            error: 'Thời hạn hết hạn không hợp lệ.',
          });
        }
        patch.expiresAt = expiresAt;
      }

      if (body.active !== undefined) {
        patch.active = Boolean(body.active);
      }

      if (body.targetUid !== undefined && existing.type === 'personal') {
        const targetUid = typeof body.targetUid === 'string' ? body.targetUid.trim() : '';
        if (!targetUid || targetUid.length > 128) {
          return jsonResponse(request, 400, {
            ok: false,
            code: 'INVALID_TARGET_UID',
            error: 'UID người nhận không hợp lệ.',
          });
        }
        patch.targetUid = targetUid;
      }

      if (body.note !== undefined) {
        patch.note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';
      }

      const updated = await store.updateGiftcode(codeId, patch);
      return jsonResponse(request, 200, {
        ok: true,
        giftcode: { ...updated, status: computeStatus(updated, nowMs) },
      });
    }

    // --- POST /api/giftcode/disable ---
    if (pathname === '/api/giftcode/disable' && method === 'POST') {
      const body = await readJsonBody(request);
      if (!body || typeof body.codeId !== 'string' || !body.codeId.trim()) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_BODY', error: 'Thiếu mã định danh Giftcode.' });
      }

      const active = body.active === true ? true : false;
      const updated = await store.updateGiftcode(body.codeId.trim(), {
        active,
        updatedAt: new Date(nowMs).toISOString(),
      });

      return jsonResponse(request, 200, {
        ok: true,
        giftcode: { ...updated, status: computeStatus(updated, nowMs) },
      });
    }

    // --- GET /api/giftcode/history ---
    if (pathname === '/api/giftcode/history' && method === 'GET') {
      const codeIdFilter = (url.searchParams.get('codeId') || '').trim();
      const uidFilter = (url.searchParams.get('uid') || '').trim();
      const limitParam = Number(url.searchParams.get('limit') || 100);
      const limit = Number.isInteger(limitParam) && limitParam > 0 ? Math.min(limitParam, 500) : 100;

      const redemptions = await store.listRedemptions();
      const filtered = redemptions
        .filter((r) => {
          if (codeIdFilter && r.codeId !== codeIdFilter) return false;
          if (uidFilter && r.uid !== uidFilter) return false;
          return true;
        })
        .sort((a, b) => Date.parse(b.redeemedAt || 0) - Date.parse(a.redeemedAt || 0))
        .slice(0, limit);

      return jsonResponse(request, 200, {
        ok: true,
        history: filtered,
      });
    }

    // --- GET /api/giftcode/reports/list ---
    if (pathname === '/api/giftcode/reports/list' && method === 'GET') {
      const statusFilter = (url.searchParams.get('status') || 'all').trim();
      const subjectFilter = (url.searchParams.get('subject') || 'all').trim();
      const search = (url.searchParams.get('search') || '').trim().toLowerCase();

      const reports = await store.listQuestionReports();
      const sorted = reports.sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));

      const stats = {
        total: sorted.length,
        pending: sorted.filter((r) => (r.status || 'pending') === 'pending').length,
        resolved: sorted.filter((r) => r.status === 'resolved').length,
        dismissed: sorted.filter((r) => r.status === 'dismissed').length,
      };

      const filtered = sorted.filter((r) => {
        const st = r.status || 'pending';
        if (statusFilter !== 'all' && st !== statusFilter) return false;
        if (subjectFilter !== 'all' && r.subject !== subjectFilter) return false;
        if (search) {
          const hay = [
            r.questionId,
            r.source,
            r.questionPreview,
            r.note,
            r.adminNote,
            r.reporterEmail,
            r.reporterUid,
          ]
            .map((v) => String(v || '').toLowerCase())
            .join(' ');
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      return jsonResponse(request, 200, {
        ok: true,
        stats,
        reports: filtered,
      });
    }

    // --- POST /api/giftcode/reports/update ---
    if (pathname === '/api/giftcode/reports/update' && method === 'POST') {
      const body = await readJsonBody(request);
      const reportId = body && typeof body.reportId === 'string' ? body.reportId.trim() : '';
      if (!reportId || !/^[a-zA-Z0-9_-]{8,64}$/.test(reportId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_REPORT_ID', error: 'Mã báo lỗi không hợp lệ.' });
      }

      const allowedStatuses = new Set(['pending', 'resolved', 'dismissed']);
      const status = typeof body.status === 'string' ? body.status.trim() : '';
      if (!allowedStatuses.has(status)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_STATUS', error: 'Trạng thái không hợp lệ.' });
      }

      const nowIso = new Date(nowMs).toISOString();
      const patch = {
        status,
        updatedAt: nowIso,
        resolvedAt: status === 'pending' ? null : nowIso,
        resolvedBy: status === 'pending' ? null : user.uid,
      };
      if (body.adminNote !== undefined) {
        patch.adminNote = typeof body.adminNote === 'string' ? body.adminNote.trim().slice(0, 300) : '';
      }

      const updated = await store.updateQuestionReport(reportId, patch);
      return jsonResponse(request, 200, {
        ok: true,
        report: updated,
      });
    }

    // --- POST /api/giftcode/reports/delete ---
    if (pathname === '/api/giftcode/reports/delete' && method === 'POST') {
      const body = await readJsonBody(request);
      const reportId = body && typeof body.reportId === 'string' ? body.reportId.trim() : '';
      if (!reportId || !/^[a-zA-Z0-9_-]{8,64}$/.test(reportId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_REPORT_ID', error: 'Mã báo lỗi không hợp lệ.' });
      }
      await store.deleteQuestionReport(reportId);
      return jsonResponse(request, 200, { ok: true, id: reportId });
    }

    // --- GET /api/giftcode/users/list ---
    if (pathname === '/api/giftcode/users/list' && method === 'GET') {
      const search = (url.searchParams.get('search') || '').trim().toLowerCase();
      const roleFilter = (url.searchParams.get('role') || 'all').trim().toLowerCase();
      const adminUidSet = getAdminUidSet(env);

      const rawUsers = await store.listUsers();
      const normalized = rawUsers.map((u) => {
        const uid = String(u.id || u.uid || '');
        const isAdmin = adminUidSet.has(uid);
        const vipState = resolveVipState(u.vipUntil, nowMs);
        const svipState = resolveSvipState(u.svipUntil, nowMs);
        const coins = Number.isFinite(Number(u.coins)) ? Math.max(0, Math.floor(Number(u.coins))) : 0;
        const role = resolveAccountRole({ isAdmin, isVip: vipState.isVip, isSvip: svipState.isSvip });
        return {
          uid,
          email: typeof u.email === 'string' ? u.email : null,
          displayName: typeof u.displayName === 'string' ? u.displayName : null,
          coins,
          isAdmin,
          isVip: vipState.isVip,
          vipUntil: vipState.vipUntil,
          isSvip: svipState.isSvip,
          svipUntil: svipState.svipUntil,
          role,
          createdAt: typeof u.createdAt === 'string' ? u.createdAt : null,
          updatedAt: typeof u.updatedAt === 'string' ? u.updatedAt : null,
        };
      });

      normalized.sort((a, b) => {
        const ta = Date.parse(a.updatedAt || a.createdAt || 0) || 0;
        const tb = Date.parse(b.updatedAt || b.createdAt || 0) || 0;
        return tb - ta;
      });

      const stats = {
        total: normalized.length,
        vipActive: normalized.filter((u) => u.isVip).length,
        svipActive: normalized.filter((u) => u.isSvip).length,
        adminCount: normalized.filter((u) => u.isAdmin).length,
        totalCoins: normalized.reduce((sum, u) => sum + u.coins, 0),
      };

      const filtered = normalized.filter((u) => {
        if (roleFilter === 'admin' && !u.isAdmin) return false;
        if (roleFilter === 'svip' && !u.isSvip) return false;
        if (roleFilter === 'vip' && !u.isVip) return false;
        if (roleFilter === 'student' && (u.isAdmin || u.isVip || u.isSvip)) return false;
        if (search) {
          const hay = [u.uid, u.email, u.displayName, u.role]
            .map((v) => String(v || '').toLowerCase())
            .join(' ');
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      return jsonResponse(request, 200, {
        ok: true,
        stats,
        users: filtered,
      });
    }

    // --- POST /api/giftcode/users/adjust-coins ---
    if (pathname === '/api/giftcode/users/adjust-coins' && method === 'POST') {
      const body = await readJsonBody(request);
      const uid = body && typeof body.uid === 'string' ? body.uid.trim() : '';
      if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_UID', error: 'UID người dùng không hợp lệ.' });
      }

      const mode = body.mode === 'set' ? 'set' : body.mode === 'add' ? 'add' : '';
      if (!mode) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_MODE', error: 'Chế độ cập nhật Coins không hợp lệ.' });
      }

      const amount = Number(body.amount);
      if (!Number.isInteger(amount)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_AMOUNT', error: 'Số Coins phải là số nguyên.' });
      }
      if (mode === 'set' && (amount < 0 || amount > 10_000_000)) {
        return jsonResponse(request, 400, {
          ok: false,
          code: 'INVALID_AMOUNT',
          error: 'Số Coins đặt trực tiếp phải từ 0 đến 10.000.000.',
        });
      }
      if (mode === 'add' && (amount === 0 || amount < -10_000_000 || amount > 10_000_000)) {
        return jsonResponse(request, 400, {
          ok: false,
          code: 'INVALID_AMOUNT',
          error: 'Số Coins cộng/trừ phải khác 0 và trong khoảng -10.000.000 đến 10.000.000.',
        });
      }

      const result = await store.adjustUserCoinsTransaction({ uid, mode, amount, nowMs });
      return jsonResponse(request, 200, { ok: true, result });
    }

    // --- POST /api/giftcode/users/update-vip ---
    if (pathname === '/api/giftcode/users/update-vip' && method === 'POST') {
      const body = await readJsonBody(request);
      const uid = body && typeof body.uid === 'string' ? body.uid.trim() : '';
      if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_UID', error: 'UID người dùng không hợp lệ.' });
      }

      const action = body.action === 'grant' ? 'grant' : body.action === 'revoke' ? 'revoke' : '';
      if (!action) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_ACTION', error: 'Thao tác VIP không hợp lệ.' });
      }

      let days = 0;
      if (action === 'grant') {
        const parsedDays = Number(body.days);
        if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) {
          return jsonResponse(request, 400, {
            ok: false,
            code: 'INVALID_VIP_DAYS',
            error: 'Số ngày VIP cấp thêm phải là số nguyên từ 1 đến 365.',
          });
        }
        days = parsedDays;
      }

      const result = await store.updateUserVipTransaction({ uid, action, days, nowMs });
      return jsonResponse(request, 200, { ok: true, result });
    }

    // --- POST /api/giftcode/users/update-svip ---
    if (pathname === '/api/giftcode/users/update-svip' && method === 'POST') {
      const body = await readJsonBody(request);
      const uid = body && typeof body.uid === 'string' ? body.uid.trim() : '';
      if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_UID', error: 'UID người dùng không hợp lệ.' });
      }

      const action = body.action === 'grant' ? 'grant' : body.action === 'revoke' ? 'revoke' : '';
      if (!action) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_ACTION', error: 'Thao tác SVIP không hợp lệ.' });
      }

      let days = 0;
      if (action === 'grant') {
        const parsedDays = Number(body.days);
        if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) {
          return jsonResponse(request, 400, {
            ok: false,
            code: 'INVALID_VIP_DAYS',
            error: 'Số ngày SVIP cấp thêm phải là số nguyên từ 1 đến 365.',
          });
        }
        days = parsedDays;
      }

      const result = await store.updateUserSvipTransaction({ uid, action, days, nowMs });
      return jsonResponse(request, 200, { ok: true, result });
    }

    // --- Live Question Bank Management (Admin only) ---
    const Q_ALLOWED_SUBJECTS = new Set(['lichsu_hk1', 'tinhoc_hk1', 'toan_ontap', 'vatly_ontap', 'sinhhoc_hk1', 'tienganh_hk1']);
    const Q_ALLOWED_SECTIONS = new Set(['TN', 'DS', 'TLN']);
    const Q_ID_REGEX = /^[a-zA-Z0-9_-]{2,64}$/;

    const sanitizeQuestionMarkup = (raw, maxLen) => {
      if (typeof raw !== 'string') return '';
      return raw
        .slice(0, maxLen)
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<\/?script[^>]*>/gi, '')
        .replace(/\bon[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/javascript\s*:/gi, '');
    };

    const normalizeQuestionPayload = (subject, section, questionId, rawData) => {
      if (!Q_ALLOWED_SUBJECTS.has(subject)) {
        return { error: 'Môn học không hợp lệ.', code: 'INVALID_SUBJECT' };
      }
      if (!Q_ALLOWED_SECTIONS.has(section)) {
        return { error: 'Phần câu hỏi không hợp lệ.', code: 'INVALID_SECTION' };
      }
      if (section === 'TLN' && subject !== 'toan_ontap' && subject !== 'vatly_ontap' && subject !== 'sinhhoc_hk1') {
        return { error: 'Môn này chỉ hỗ trợ câu Trắc nghiệm (TN) và Đúng/Sai (ĐS).', code: 'INVALID_SECTION' };
      }
      if (!Q_ID_REGEX.test(questionId)) {
        return { error: 'ID câu hỏi chỉ gồm chữ, số, "_" hoặc "-" (2–64 ký tự).', code: 'INVALID_QUESTION_ID' };
      }
      if (!rawData || typeof rawData !== 'object') {
        return { error: 'Thiếu dữ liệu câu hỏi.', code: 'INVALID_DATA' };
      }

      const qText = sanitizeQuestionMarkup(String(rawData.q || '').trim(), 4000);
      if (!qText) {
        return { error: 'Nội dung câu hỏi không được để trống.', code: 'EMPTY_QUESTION' };
      }

      const isSafeImageSrc = (val) => {
        if (typeof val !== 'string') return false;
        const s = val.trim();
        if (!s || s.length > 350_000) return false;
        return /^(\/(?:public\/)?assets\/|https:\/\/|data:image\/(?:png|jpeg|jpg|webp|gif);base64,)/i.test(s);
      };

      const usesSrc = subject === 'toan_ontap' || subject === 'vatly_ontap' || subject === 'sinhhoc_hk1';
      const srcVal = String(rawData.source ?? rawData.src ?? '').trim().slice(0, 160);
      const normalized = { id: questionId, q: qText };
      if (rawData.image === null) {
        normalized.image = null;
      } else if (typeof rawData.image === 'string' && rawData.image.trim()) {
        if (!isSafeImageSrc(rawData.image)) {
          return { error: 'Đường dẫn/dữ liệu ảnh không hợp lệ (hỗ trợ /assets/..., https://..., hoặc ảnh PNG/JPG/WebP tải lên dưới ~250KB).', code: 'INVALID_IMAGE' };
        }
        normalized.image = rawData.image.trim();
      }
      if (typeof rawData.sol === 'string' && rawData.sol.trim()) {
        normalized.sol = sanitizeQuestionMarkup(rawData.sol.trim(), 4000);
      }
      if (usesSrc) {
        normalized.src = srcVal;
        if (subject === 'toan_ontap') {
          normalized.ch = Number(rawData.ch) === 2 ? 2 : 1;
        }
        if (subject === 'vatly_ontap') {
          const topic = String(rawData.topic || '').trim().slice(0, 160);
          if (topic) normalized.topic = topic;
        }
        if (typeof rawData.diagram === 'string' && rawData.diagram.trim()) {
          normalized.diagram = sanitizeQuestionMarkup(rawData.diagram.trim(), 16000);
        } else if (rawData.diagram === null) {
          normalized.diagram = null;
        }
      } else if (srcVal) {
        normalized.source = srcVal;
      }

      if (section === 'TN') {
        if (!Array.isArray(rawData.options) || rawData.options.length !== 4) {
          return { error: 'Câu Trắc nghiệm phải có đúng 4 đáp án A, B, C, D.', code: 'INVALID_OPTIONS' };
        }
        const opts = rawData.options.map((o) => sanitizeQuestionMarkup(String(o ?? '').trim(), 1200));
        if (opts.some((o) => !o)) {
          return { error: 'Các đáp án A, B, C, D không được để trống.', code: 'INVALID_OPTIONS' };
        }
        const ans = Number(rawData.answer);
        if (!Number.isInteger(ans) || ans < 0 || ans > 3) {
          return { error: 'Đáp án đúng phải là 0 (A), 1 (B), 2 (C) hoặc 3 (D).', code: 'INVALID_ANSWER' };
        }
        normalized.options = opts;
        normalized.answer = ans;
        if (usesSrc) normalized.cols2 = Boolean(rawData.cols2);
      } else if (section === 'DS') {
        const rawItems = Array.isArray(rawData.items)
          ? rawData.items
          : Array.isArray(rawData.statements)
            ? rawData.statements
            : null;
        if (!rawItems || rawItems.length !== 4) {
          return { error: 'Câu Đúng/Sai phải có đúng 4 ý a, b, c, d.', code: 'INVALID_ITEMS' };
        }
        const items = rawItems.map((it) => sanitizeQuestionMarkup(String(it ?? '').trim(), 1200));
        if (items.some((it) => !it)) {
          return { error: 'Các ý a, b, c, d không được để trống.', code: 'INVALID_ITEMS' };
        }
        if (!Array.isArray(rawData.answers) || rawData.answers.length !== 4) {
          return { error: 'Câu Đúng/Sai phải có đúng 4 đáp án Đúng/Sai.', code: 'INVALID_ANSWERS' };
        }
        if (usesSrc) normalized.statements = items;
        else normalized.items = items;
        normalized.answers = rawData.answers.map((a) => Boolean(a));
      } else if (section === 'TLN') {
        const ansRaw = rawData.answer !== undefined && rawData.answer !== null ? String(rawData.answer).trim() : '';
        if (!ansRaw || ansRaw.length > 40) {
          return { error: 'Đáp án Trả lời ngắn không hợp lệ (1–40 ký tự).', code: 'INVALID_ANSWER' };
        }
        const numVal = Number(ansRaw.replace(',', '.'));
        normalized.answer = Number.isFinite(numVal) && /^-?\d+(?:[.,]\d+)?$/.test(ansRaw) ? numVal : ansRaw;
        const disp = String(rawData.displayAnswer ?? ansRaw).trim().slice(0, 60);
        normalized.displayAnswer = disp || ansRaw;
      }

      return { data: normalized };
    };

    // --- GET /api/giftcode/questions/admin-overrides ---
    if (pathname === '/api/giftcode/questions/admin-overrides' && method === 'GET') {
      const overrides = await store.listQuestionOverrides();
      return jsonResponse(request, 200, { ok: true, overrides });
    }

    // --- POST /api/giftcode/questions/save ---
    if (pathname === '/api/giftcode/questions/save' && method === 'POST') {
      const body = await readJsonBody(request);
      if (!body) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_BODY', error: 'Dữ liệu gửi lên không hợp lệ.' });
      }
      const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
      const section = typeof body.section === 'string' ? body.section.trim().toUpperCase() : '';
      const questionId = typeof body.questionId === 'string' ? body.questionId.trim() : '';
      const isCustom = Boolean(body.isCustom);

      const validated = normalizeQuestionPayload(subject, section, questionId, body.data);
      if (validated.error) {
        return jsonResponse(request, 400, { ok: false, code: validated.code, error: validated.error });
      }

      const key = `${subject}__${questionId}`;
      const nowIso = new Date(nowMs).toISOString();
      const saved = await store.upsertQuestionOverride(key, {
        key,
        subject,
        section,
        questionId,
        action: 'upsert',
        isCustom,
        data: validated.data,
        updatedAt: nowIso,
        updatedBy: user.uid,
      });

      return jsonResponse(request, 200, { ok: true, override: saved });
    }

    // --- POST /api/giftcode/questions/bulk-save ---
    if (pathname === '/api/giftcode/questions/bulk-save' && method === 'POST') {
      const body = await readJsonBody(request);
      if (!body || !Array.isArray(body.items) || !body.items.length) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_BODY', error: 'Danh sách câu hỏi cần nhập đang trống.' });
      }
      if (body.items.length > 100) {
        return jsonResponse(request, 400, { ok: false, code: 'TOO_MANY_ITEMS', error: 'Mỗi lần chỉ nhập tối đa 100 câu hỏi.' });
      }

      const nowIso = new Date(nowMs).toISOString();
      const writes = [];
      const seenKeys = new Set();

      for (let i = 0; i < body.items.length; i++) {
        const entry = body.items[i] || {};
        const subject = typeof entry.subject === 'string' ? entry.subject.trim() : '';
        const section = typeof entry.section === 'string' ? entry.section.trim().toUpperCase() : '';
        const questionId = typeof entry.questionId === 'string' ? entry.questionId.trim() : '';
        const validated = normalizeQuestionPayload(subject, section, questionId, entry.data);
        if (validated.error) {
          return jsonResponse(request, 400, {
            ok: false,
            code: validated.code,
            error: `Lỗi ở mục #${i + 1} (${questionId || 'chưa có ID'}): ${validated.error}`,
          });
        }
        const key = `${subject}__${questionId}`;
        if (seenKeys.has(key)) {
          return jsonResponse(request, 400, {
            ok: false,
            code: 'DUPLICATE_ID',
            error: `Trùng ID "${questionId}" trong danh sách nhập.`,
          });
        }
        seenKeys.add(key);
        writes.push({
          key,
          data: {
            key,
            subject,
            section,
            questionId,
            action: 'upsert',
            isCustom: entry.isCustom !== false,
            data: validated.data,
            updatedAt: nowIso,
            updatedBy: user.uid,
          },
        });
      }

      const res = await store.bulkUpsertQuestionOverrides(writes);
      return jsonResponse(request, 200, { ok: true, saved: res.saved, items: writes.map((w) => w.data) });
    }

    // --- POST /api/giftcode/questions/delete ---
    if (pathname === '/api/giftcode/questions/delete' && method === 'POST') {
      const body = await readJsonBody(request);
      const subject = body && typeof body.subject === 'string' ? body.subject.trim() : '';
      const section = body && typeof body.section === 'string' ? body.section.trim().toUpperCase() : '';
      const questionId = body && typeof body.questionId === 'string' ? body.questionId.trim() : '';
      if (!Q_ALLOWED_SUBJECTS.has(subject) || !Q_ALLOWED_SECTIONS.has(section) || !Q_ID_REGEX.test(questionId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_PARAMS', error: 'Thông tin câu hỏi cần xoá không hợp lệ.' });
      }
      const key = `${subject}__${questionId}`;
      if (body.hardDelete === true) {
        await store.deleteQuestionOverride(key);
        return jsonResponse(request, 200, { ok: true, key, hardDeleted: true });
      }
      const nowIso = new Date(nowMs).toISOString();
      const saved = await store.upsertQuestionOverride(key, {
        key,
        subject,
        section,
        questionId,
        action: 'delete',
        isCustom: false,
        data: null,
        updatedAt: nowIso,
        updatedBy: user.uid,
      });
      return jsonResponse(request, 200, { ok: true, override: saved });
    }

    // --- POST /api/giftcode/questions/restore ---
    if (pathname === '/api/giftcode/questions/restore' && method === 'POST') {
      const body = await readJsonBody(request);
      const subject = body && typeof body.subject === 'string' ? body.subject.trim() : '';
      const questionId = body && typeof body.questionId === 'string' ? body.questionId.trim() : '';
      if (!Q_ALLOWED_SUBJECTS.has(subject) || !Q_ID_REGEX.test(questionId)) {
        return jsonResponse(request, 400, { ok: false, code: 'INVALID_PARAMS', error: 'Thông tin câu hỏi cần khôi phục không hợp lệ.' });
      }
      const key = `${subject}__${questionId}`;
      await store.deleteQuestionOverride(key);
      return jsonResponse(request, 200, { ok: true, key, restored: true });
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
    return jsonResponse(request, 500, {
      ok: false,
      code: 'INTERNAL_ERROR',
      error: 'Có lỗi xảy ra, vui lòng thử lại sau.',
    });
  }
}
