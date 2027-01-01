/**
 * BEOs Study — Custom Exam Player Logic
 * - Fetches metadata from /api/exams/detail (answers stripped server-side).
 * - Enforces rank & coin deduction strictly on backend via /api/exams/enter with idempotent requestId.
 * - Submits answers to /api/exams/submit for server-side grading & explanations.
 * - Uses safe DOM rendering (createElement / textContent).
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged,
  signOut,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { clearSessionLogin, isSessionExpired } from '/public/auth-session.js?v=2';

const firebaseConfig = {
  apiKey: 'AIzaSyDJL_n10kSDc1qa0BQK1bArF40Toundrcg',
  authDomain: 'beos-34c67.firebaseapp.com',
  projectId: 'beos-34c67',
  storageBucket: 'beos-34c67.firebasestorage.app',
  messagingSenderId: '189164399322',
  appId: '1:189164399322:web:ac83d4c779820e668293e3',
  measurementId: 'G-FH14Z9T85N',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const SUBJECT_LABELS = {
  toan: 'Toán',
  vatli: 'Vật Lí',
  hoahoc: 'Hoá Học',
  sinhhoc: 'Sinh Học',
  tinhoc: 'Tin Học',
  nguvan: 'Ngữ Văn',
  lichsu: 'Lịch Sử',
  tienganh: 'Tiếng Anh',
};
const CAT_LABELS = { hk1: 'HK1', hk2: 'HK2', thpt: 'THPT', ontap: 'Ôn Tập' };

const examId = (new URLSearchParams(window.location.search).get('id') || '').trim();
let currentUser = null;
let examMeta = null;
let activeQuestions = null;
let answersState = { tn: {}, ds: {}, tln: {} };
let timerHandle = null;
let startedAtMs = 0;
let remainingSeconds = 0;
let isEntering = false;
let isSubmitting = false;

function getOrCreateEnterRequestId() {
  const key = `beos_exam_enter_req_${examId}`;
  try {
    const existing = sessionStorage.getItem(key);
    if (existing && /^[A-Za-z0-9_-]{8,80}$/.test(existing)) return existing;
    const next = `req_${crypto.randomUUID().replace(/-/g, '')}`;
    sessionStorage.setItem(key, next);
    return next;
  } catch {
    return `req_${crypto.randomUUID().replace(/-/g, '')}`;
  }
}

function clearEnterRequestId() {
  try { sessionStorage.removeItem(`beos_exam_enter_req_${examId}`); } catch {}
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      node.setAttribute(k, v === true ? '' : String(v));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function isSafeImg(raw) {
  if (typeof raw !== 'string') return false;
  const s = raw.trim();
  if (!s || s.length > 350000) return false;
  if (/^\/(?:public\/)?assets\/[A-Za-z0-9._/-]+$/.test(s)) return true;
  if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) return true;
  return false;
}

function showView(view) {
  document.getElementById('player-loading').classList.toggle('hidden', view !== 'loading');
  document.getElementById('player-error').classList.toggle('hidden', view !== 'error');
  document.getElementById('player-lobby').classList.toggle('hidden', view !== 'lobby');
  document.getElementById('player-exam').classList.toggle('hidden', view !== 'exam');
  document.getElementById('player-result').classList.toggle('hidden', view !== 'result');
}

function showError(title, msg) {
  document.getElementById('player-error-title').textContent = title;
  document.getElementById('player-error-msg').textContent = msg;
  showView('error');
}

function statBox(label, val) {
  return el('div', { className: 'ec-stat-box' }, [
    el('span', { className: 'ec-stat-label', text: label }),
    el('span', { className: 'ec-stat-val', text: val }),
  ]);
}

function answerOriginBadge(source) {
  if (source === 'document') {
    return el('span', { className: 'ec-badge ec-badge-doc', text: 'Đáp án gốc' });
  }
  if (source === 'ai_inferred') {
    return el('span', { className: 'ec-badge ec-badge-ai', text: 'AI suy luận' });
  }
  return el('span', { className: 'ec-badge ec-badge-missing', text: 'Chưa có đáp án' });
}

async function apiFetch(url, options = {}) {
  const token = await currentUser.getIdToken();
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Yêu cầu thất bại.');
  }
  return data;
}

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function startTimer() {
  clearInterval(timerHandle);
  const pill = document.getElementById('timer-pill');
  const txt = document.getElementById('timer-text');
  startedAtMs = Date.now();
  if (examMeta.isUnlimitedTime || !examMeta.durationMinutes) {
    pill.classList.remove('hidden');
    txt.textContent = 'Không giới hạn';
    return;
  }
  remainingSeconds = examMeta.durationMinutes * 60;
  pill.classList.remove('hidden');
  txt.textContent = formatTimer(remainingSeconds);
  timerHandle = setInterval(() => {
    remainingSeconds -= 1;
    txt.textContent = formatTimer(remainingSeconds);
    if (remainingSeconds <= 0) {
      clearInterval(timerHandle);
      submitExam(true);
    }
  }, 1000);
}

function renderLobby(data) {
  examMeta = data.exam;
  const user = data.user || {};
  const access = data.access || {};
  document.title = `${examMeta.title} | BEOs Study`;

  document.getElementById('lobby-meta-kicker').textContent =
    `${SUBJECT_LABELS[examMeta.subject] || examMeta.subject} • ${CAT_LABELS[examMeta.category] || examMeta.category}`;
  document.getElementById('lobby-title').textContent = examMeta.title;
  document.getElementById('lobby-desc').textContent =
    examMeta.description || 'Hãy kiểm tra thông tin quyền tham gia và mức phí trước khi bắt đầu làm bài.';

  document.getElementById('lobby-stats').replaceChildren(
    statBox('Cấu trúc đề', `${examMeta.tnCount} TN · ${examMeta.dsCount} Đ/S · ${examMeta.tlnCount} TLN`),
    statBox('Thời gian', examMeta.isUnlimitedTime ? 'Không giới hạn' : `${examMeta.durationMinutes} phút`),
    statBox('Rank yêu cầu', (examMeta.allowedRanks || []).join(', ')),
    statBox('Phí tham gia', access.hasActiveAccess ? 'Đã mở khóa' : (access.requiredFee > 0 ? `${access.requiredFee.toLocaleString('vi-VN')} coins` : 'Miễn phí'))
  );

  const notice = document.getElementById('lobby-notice');
  const startBtn = document.getElementById('btn-start-exam');
  const startLabel = document.getElementById('btn-start-label');

  if (!access.eligible) {
    notice.className = 'ec-banner error';
    notice.replaceChildren(el('i', { className: 'fa-solid fa-ban' }), el('span', { text: access.reason || 'Tài khoản của bạn chưa đủ rank để vào đề này.' }));
    startBtn.disabled = true;
    startLabel.textContent = 'Không đủ quyền tham gia';
  } else if (access.hasActiveAccess) {
    notice.className = 'ec-banner success';
    notice.replaceChildren(el('i', { className: 'fa-solid fa-circle-check' }), el('span', { text: 'Bạn đang có phiên làm bài chưa nộp. Nhấn tiếp tục mà không bị trừ lại coins.' }));
    startBtn.disabled = false;
    startLabel.textContent = 'Tiếp tục làm bài';
  } else if (access.requiredFee > 0 && !access.canAfford) {
    notice.className = 'ec-banner error';
    notice.replaceChildren(
      el('i', { className: 'fa-solid fa-coins' }),
      el('span', { text: `Số dư hiện tại (${(user.coins || 0).toLocaleString('vi-VN')} coins) không đủ để trả phí ${access.requiredFee.toLocaleString('vi-VN')} coins.` })
    );
    startBtn.disabled = true;
    startLabel.textContent = 'Không đủ Coins';
  } else if (access.requiredFee > 0) {
    notice.className = 'ec-banner warning';
    notice.replaceChildren(
      el('i', { className: 'fa-solid fa-coins' }),
      el('span', { text: `Xác nhận tham gia sẽ trừ ${access.requiredFee.toLocaleString('vi-VN')} coins từ ví của bạn (hiện có ${(user.coins || 0).toLocaleString('vi-VN')} coins).` })
    );
    startBtn.disabled = false;
    startLabel.textContent = `Xác nhận trả ${access.requiredFee.toLocaleString('vi-VN')} coins & Bắt đầu`;
  } else {
    notice.className = 'ec-banner info';
    notice.replaceChildren(
      el('i', { className: 'fa-solid fa-shield-halved' }),
      el('span', { text: `Rank của bạn (${user.effectiveRank || 'STUDENT'}) đủ điều kiện tham gia miễn phí.` })
    );
    startBtn.disabled = false;
    startLabel.textContent = 'Bắt đầu làm bài';
  }

  showView('lobby');
}

function renderActiveExam(questions) {
  activeQuestions = questions;
  answersState = { tn: {}, ds: {}, tln: {} };

  document.getElementById('active-exam-title').textContent = examMeta.title;
  document.getElementById('active-exam-sub').textContent =
    `${SUBJECT_LABELS[examMeta.subject] || examMeta.subject} · ${CAT_LABELS[examMeta.category] || examMeta.category} · ${questions.tn.length} TN + ${questions.ds.length} Đ/S + ${questions.tln.length} TLN`;

  const container = document.getElementById('player-questions-container');
  container.replaceChildren();

  // TN
  if (questions.tn.length > 0) {
    container.appendChild(el('h3', { style: 'font-size:1rem; font-weight:800;', text: 'Phần I: Trắc nghiệm nhiều lựa chọn' }));
    questions.tn.forEach((q, idx) => {
      const card = el('div', { className: 'ec-q-card' }, [
        el('div', { className: 'ec-q-title' }, [
          el('span', { className: 'ec-badge ec-badge-info', text: `Câu ${idx + 1}` }),
        ]),
        el('div', { style: 'font-weight:600; white-space:pre-wrap; line-height:1.5;', text: q.question }),
        isSafeImg(q.image) ? el('img', { src: q.image, alt: `Hình câu ${idx + 1}`, className: 'ec-q-img-preview' }) : null,
      ]);
      const optsGrid = el('div', { className: 'ec-grid-2', style: 'gap:8px;' });
      ['A', 'B', 'C', 'D'].forEach((letter, i) => {
        const optBtn = el('label', { className: 'ec-choice-card', style: 'font-weight:500;' });
        const radio = el('input', {
          type: 'radio',
          name: `tn_${q.id}`,
          value: letter,
          onchange: () => {
            answersState.tn[q.id] = letter;
            optsGrid.querySelectorAll('.ec-choice-card').forEach((c) => c.classList.remove('selected'));
            optBtn.classList.add('selected');
          },
        });
        optBtn.append(radio, el('span', { text: `${letter}. ${(q.options || [])[i] || ''}` }));
        optsGrid.appendChild(optBtn);
      });
      card.appendChild(optsGrid);
      container.appendChild(card);
    });
  }

  // DS
  if (questions.ds.length > 0) {
    container.appendChild(el('h3', { style: 'font-size:1rem; font-weight:800; margin-top:8px;', text: 'Phần II: Trắc nghiệm Đúng / Sai' }));
    questions.ds.forEach((q, idx) => {
      const card = el('div', { className: 'ec-q-card' }, [
        el('div', { className: 'ec-q-title' }, [
          el('span', { className: 'ec-badge ec-badge-info', text: `Câu ${idx + 1}` }),
        ]),
        el('div', { style: 'font-weight:600; white-space:pre-wrap; line-height:1.5;', text: q.question }),
        isSafeImg(q.image) ? el('img', { src: q.image, alt: `Hình câu Đ/S ${idx + 1}`, className: 'ec-q-img-preview' }) : null,
      ]);
      ['a', 'b', 'c', 'd'].forEach((key, i) => {
        const select = el('select', {
          className: 'ec-select',
          onchange: (e) => {
            const arr = Array.isArray(answersState.ds[q.id]) ? [...answersState.ds[q.id]] : [null, null, null, null];
            arr[i] = e.target.value === 'D' ? true : e.target.value === 'S' ? false : null;
            answersState.ds[q.id] = arr;
          },
        }, [
          el('option', { value: '', text: 'Chọn...' }),
          el('option', { value: 'D', text: 'Đúng' }),
          el('option', { value: 'S', text: 'Sai' }),
        ]);
        card.appendChild(
          el('div', { className: 'ec-opt-row ds-row' }, [
            el('span', { className: 'ec-opt-key', text: `${key})` }),
            el('span', { style: 'font-size:0.86rem;', text: (q.statements || [])[i] || '' }),
            select,
          ])
        );
      });
      container.appendChild(card);
    });
  }

  // TLN
  if (questions.tln.length > 0) {
    container.appendChild(el('h3', { style: 'font-size:1rem; font-weight:800; margin-top:8px;', text: 'Phần III: Trả lời ngắn' }));
    questions.tln.forEach((q, idx) => {
      const input = el('input', {
        type: 'text',
        className: 'ec-input',
        placeholder: 'Nhập đáp án của bạn...',
        style: 'max-width:300px;',
        oninput: (e) => { answersState.tln[q.id] = e.target.value; },
      });
      container.appendChild(
        el('div', { className: 'ec-q-card' }, [
          el('div', { className: 'ec-q-title' }, [
            el('span', { className: 'ec-badge ec-badge-info', text: `Câu ${idx + 1}` }),
          ]),
          el('div', { style: 'font-weight:600; white-space:pre-wrap; line-height:1.5;', text: q.question }),
          isSafeImg(q.image) ? el('img', { src: q.image, alt: `Hình câu TLN ${idx + 1}`, className: 'ec-q-img-preview' }) : null,
          input,
        ])
      );
    });
  }

  showView('exam');
  startTimer();
}

async function handleEnterExam() {
  if (isEntering) return;
  isEntering = true;
  const btn = document.getElementById('btn-start-exam');
  btn.disabled = true;
  try {
    const res = await apiFetch('/api/exams/enter', {
      method: 'POST',
      body: JSON.stringify({
        examId,
        requestId: getOrCreateEnterRequestId(),
      }),
    });
    examMeta = res.exam;
    renderActiveExam(res.questions);
  } catch (err) {
    showError('Không thể vào làm bài', err.message);
  } finally {
    isEntering = false;
    btn.disabled = false;
  }
}

async function submitExam(autoTimeout = false) {
  if (isSubmitting) return;
  if (!autoTimeout && !confirm('Bạn chắc chắn muốn nộp bài ngay bây giờ?')) return;
  isSubmitting = true;
  clearInterval(timerHandle);
  document.getElementById('timer-pill').classList.add('hidden');
  document.getElementById('btn-submit-exam').disabled = true;
  document.getElementById('btn-submit-exam-bottom').disabled = true;

  try {
    const elapsedSec = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
    const res = await apiFetch('/api/exams/submit', {
      method: 'POST',
      body: JSON.stringify({
        examId,
        answers: answersState,
        durationSeconds: elapsedSec,
      }),
    });
    clearEnterRequestId();
    renderResult(res.grading);
  } catch (err) {
    showError('Không thể nộp bài', err.message);
  } finally {
    isSubmitting = false;
  }
}

function renderResult(grading) {
  document.getElementById('result-title').textContent = examMeta.title;
  const c = grading.counts || {};
  document.getElementById('result-stats').replaceChildren(
    statBox('Điểm (thang 10)', grading.scoreOutOf10 !== null ? String(grading.scoreOutOf10) : 'Chưa chấm'),
    statBox('TN đúng', `${c.tnCorrect || 0}/${c.tnTotal || 0}`),
    statBox('Đ/S đúng hết', `${c.dsPerfectCount || 0}/${c.dsTotal || 0}`),
    statBox('TLN đúng', `${c.tlnCorrect || 0}/${c.tlnTotal || 0}`)
  );

  const box = document.getElementById('result-details-container');
  box.replaceChildren();

  const addDetailBlock = (sectionLabel, items, qMap, kind) => {
    items.forEach((d, idx) => {
      const q = qMap.get(d.id) || {};
      const statusBadge =
        d.answerSource === 'missing'
          ? el('span', { className: 'ec-badge ec-badge-missing', text: 'Không chấm' })
          : (kind === 'DS'
              ? el('span', { className: d.correctCount === 4 ? 'ec-badge ec-badge-doc' : 'ec-badge ec-badge-ai', text: `Đúng ${d.correctCount}/4 ý` })
              : el('span', { className: d.isCorrect ? 'ec-badge ec-badge-doc' : 'ec-badge ec-badge-missing', text: d.isCorrect ? 'Chính xác' : 'Chưa đúng' }));

      const formatAns = (v) => {
        if (v === null || v === undefined || v === '') return '(Bỏ trống)';
        if (kind === 'DS' && Array.isArray(v)) {
          return v.map((b, i) => `${['a', 'b', 'c', 'd'][i]}:${b === true ? 'Đ' : b === false ? 'S' : '?'}`).join(' · ');
        }
        return String(v);
      };

      box.appendChild(
        el('div', { className: 'ec-preview-q' }, [
          el('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; align-items:center;' }, [
            el('span', { className: 'ec-badge ec-badge-info', text: `${sectionLabel} • Câu ${idx + 1}` }),
            statusBadge,
            answerOriginBadge(d.answerSource),
          ]),
          el('div', { style: 'font-weight:700; white-space:pre-wrap;', text: q.question || '' }),
          el('div', { style: 'font-size:0.84rem;', text: `Bạn chọn: ${formatAns(d.userAnswer)}` }),
          d.answerSource !== 'missing'
            ? el('div', { style: 'font-size:0.84rem; font-weight:700;', text: `Đáp án đúng: ${formatAns(d.correctAnswer)}` })
            : null,
          d.explanation
            ? el('div', { className: 'ec-hint', style: 'white-space:pre-wrap;', text: `Hướng dẫn giải: ${d.explanation}` })
            : null,
        ])
      );
    });
  };

  addDetailBlock('TN', grading.details?.tn || [], new Map((activeQuestions?.tn || []).map((q) => [q.id, q])), 'TN');
  addDetailBlock('Đ/S', grading.details?.ds || [], new Map((activeQuestions?.ds || []).map((q) => [q.id, q])), 'DS');
  addDetailBlock('TLN', grading.details?.tln || [], new Map((activeQuestions?.tln || []).map((q) => [q.id, q])), 'TLN');

  showView('result');
}

document.getElementById('btn-start-exam').addEventListener('click', handleEnterExam);
document.getElementById('btn-submit-exam').addEventListener('click', () => submitExam(false));
document.getElementById('btn-submit-exam-bottom').addEventListener('click', () => submitExam(false));

setPersistence(auth, browserLocalPersistence)
  .catch(() => {})
  .finally(() => {
    onAuthStateChanged(auth, async (user) => {
      if (user && isSessionExpired(user)) {
        clearSessionLogin();
        await signOut(auth).catch(() => {});
        return;
      }
      if (!user) {
        window.location.replace(`/index.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return;
      }
      currentUser = user;
      if (!examId) {
        showError('Thiếu mã đề thi', 'Đường dẫn chưa có tham số mã đề (?id=...).');
        return;
      }
      try {
        const data = await apiFetch(`/api/exams/detail?id=${encodeURIComponent(examId)}`);
        renderLobby(data);
      } catch (err) {
        showError('Không thể tải đề thi', err.message);
      }
    });
  });
