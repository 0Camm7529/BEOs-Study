/**
 * BEOs Study — Exam Creator & Manager Frontend Module
 * Uses safe DOM builders (textContent / createElement) for XSS safety.
 * Communicates strictly with authenticated /api/exams/* endpoints.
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

const DEFAULT_SUBJECTS = [
  { slug: 'toan', name: 'Toán', icon: 'fa-solid fa-square-root-variable' },
  { slug: 'vatli', name: 'Vật Lí', icon: 'fa-solid fa-atom' },
  { slug: 'hoahoc', name: 'Hoá Học', icon: 'fa-solid fa-flask' },
  { slug: 'sinhhoc', name: 'Sinh Học', icon: 'fa-solid fa-dna' },
  { slug: 'tinhoc', name: 'Tin Học', icon: 'fa-solid fa-code' },
  { slug: 'nguvan', name: 'Ngữ Văn', icon: 'fa-solid fa-feather-pointed' },
  { slug: 'lichsu', name: 'Lịch Sử', icon: 'fa-solid fa-landmark' },
  { slug: 'tienganh', name: 'Tiếng Anh', icon: 'fa-solid fa-language' },
];

const DEFAULT_CATEGORIES = [
  { key: 'hk1', label: 'HK1', fullLabel: 'Học Kì 1' },
  { key: 'hk2', label: 'HK2', fullLabel: 'Học Kì 2' },
  { key: 'thpt', label: 'THPT', fullLabel: 'THPT' },
  { key: 'ontap', label: 'Ôn Tập', fullLabel: 'Ôn Tập' },
];

const SAMPLE_TXT = `Đề ôn tập mẫu – Toán & Hóa học
#TN
1. Giá trị của biểu thức 2x + 3 khi x = 4 là bao nhiêu? | A. 8 | B. 10 | C. 11 | D. 14
2. Công thức hóa học của axit sunfuric là gì? | A. HCl | B. H2SO4 | C. HNO3 | D. H3PO4
#DS
1. Xét các phát biểu sau về nước tinh khiết (H2O) ở điều kiện thường: | a) Nước sôi ở 100°C tại áp suất 1 atm. | b) Công thức phân tử của nước là HO2. | c) Nước là dung môi phân cực. | d) Khối lượng riêng lớn nhất ở 0°C.
#TLN
1. Tính giá trị của 15 : 3.
2. Trong phản ứng 2H2 + O2 → 2H2O, cần bao nhiêu mol H2 để tạo ra 10 mol H2O?
#DA
TN: 1C 2B
DS: 1DSDS
TLN: 1=5; 2=10
#HDG
TN:
1. Thay x = 4 vào biểu thức: 2·4 + 3 = 11.
2. Axit sunfuric có công thức H2SO4.
DS:
1. a) Đúng. b) Sai (đúng là H2O). c) Đúng. d) Sai (lớn nhất ở 4°C).
TLN:
1. 15 : 3 = 5.
2. Theo phương trình, n(H2) = n(H2O) = 10 mol.`;

let currentUser = null;
let subjects = [...DEFAULT_SUBJECTS];
let categories = [...DEFAULT_CATEGORIES];
let pdfEnabledOnServer = false;
let currentTab = 'wizard';
let currentStep = 1;
let qFilter = 'all';
let isSaving = false;
let selectedPdfFile = null;

function createEmptyState() {
  return {
    id: null,
    clientSaveId: `exam_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
    title: '',
    description: '',
    subject: 'toan',
    category: 'ontap',
    sourceType: 'txt',
    status: 'draft',
    isUnlimitedTime: false,
    durationMinutes: 45,
    allowedRanks: ['STUDENT', 'VIP', 'SVIP'],
    coinFeeEnabled: false,
    coinFee: 5,
    tn: [],
    ds: [],
    tln: [],
    tnCount: 0,
    dsCount: 0,
    tlnCount: 0,
    tnSelectedIds: [],
    dsSelectedIds: [],
    tlnSelectedIds: [],
    warnings: [],
    parseErrors: [],
  };
}

let state = createEmptyState();

// --- Safe DOM helpers ---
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

function showBanner(msg, type = 'error') {
  const box = document.getElementById('ec-banner');
  if (!box) return;
  if (!msg) {
    box.className = 'ec-banner hidden';
    box.textContent = '';
    return;
  }
  const iconMap = {
    error: 'fa-solid fa-circle-exclamation',
    success: 'fa-solid fa-circle-check',
    warning: 'fa-solid fa-triangle-exclamation',
    info: 'fa-solid fa-circle-info',
  };
  box.className = `ec-banner ${type}`;
  box.replaceChildren(
    el('i', { className: iconMap[type] || iconMap.info, style: 'margin-top:2px;' }),
    el('span', { text: msg })
  );
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function showGate(target) {
  document.getElementById('gate-loading').classList.toggle('hidden', target !== 'loading');
  document.getElementById('gate-login').classList.toggle('hidden', target !== 'login');
  document.getElementById('gate-denied').classList.toggle('hidden', target !== 'denied');
  document.getElementById('ec-app').classList.toggle('hidden', target !== 'app');
}

async function apiFetch(url, options = {}) {
  const token = await currentUser.getIdToken();
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Yêu cầu thất bại.');
  }
  return data;
}

function answerBadge(source) {
  if (source === 'document') {
    return el('span', { className: 'ec-badge ec-badge-doc' }, [
      el('i', { className: 'fa-solid fa-file-circle-check' }),
      'Từ tài liệu',
    ]);
  }
  if (source === 'ai_inferred') {
    return el('span', { className: 'ec-badge ec-badge-ai' }, [
      el('i', { className: 'fa-solid fa-robot' }),
      'AI suy luận',
    ]);
  }
  return el('span', { className: 'ec-badge ec-badge-missing' }, [
    el('i', { className: 'fa-solid fa-circle-question' }),
    'Chưa có đáp án',
  ]);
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

function compressImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type || '')) {
      reject(new Error('Chỉ hỗ trợ tệp ảnh PNG, JPG, WebP hoặc GIF.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp ảnh bị hỏng hoặc không hợp lệ.'));
      img.onload = () => {
        const attempts = [
          { maxW: 960, q: 0.82 },
          { maxW: 780, q: 0.72 },
          { maxW: 620, q: 0.6 },
        ];
        for (const { maxW, q } of attempts) {
          const scale = Math.min(1, maxW / (img.naturalWidth || img.width || maxW));
          const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
          const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let dataUrl = canvas.toDataURL('image/webp', q);
          if (!dataUrl.startsWith('data:image/webp')) {
            dataUrl = canvas.toDataURL('image/jpeg', q);
          }
          if (dataUrl.length <= 320000) {
            resolve(dataUrl);
            return;
          }
        }
        reject(new Error('Ảnh sau khi nén vẫn lớn hơn 240 KB. Vui lòng cắt nhỏ ảnh.'));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp PDF.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

function subjectLabel(slug) {
  return subjects.find((s) => s.slug === slug)?.name || slug;
}

function categoryLabel(key) {
  return categories.find((c) => c.key === key)?.label || key;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

// --- Sync section counts & selections ---
function syncSectionDefaults() {
  const syncOne = (list, countKey, selKey) => {
    const ids = new Set(list.map((q) => q.id));
    state[selKey] = (state[selKey] || []).filter((id) => ids.has(id));
    if (state[countKey] > list.length || state[countKey] === 0) {
      state[countKey] = list.length;
    }
    if (state[selKey].length !== state[countKey]) {
      const next = [...state[selKey]];
      for (const q of list) {
        if (next.length >= state[countKey]) break;
        if (!next.includes(q.id)) next.push(q.id);
      }
      state[selKey] = next.slice(0, state[countKey]);
    }
  };
  syncOne(state.tn, 'tnCount', 'tnSelectedIds');
  syncOne(state.ds, 'dsCount', 'dsSelectedIds');
  syncOne(state.tln, 'tlnCount', 'tlnSelectedIds');
}

function buildApiPayload(nextStatus) {
  return {
    id: state.id || undefined,
    clientSaveId: state.clientSaveId,
    title: state.title.trim(),
    description: state.description.trim(),
    subject: state.subject,
    category: state.category,
    sourceType: state.sourceType,
    status: nextStatus,
    isUnlimitedTime: state.isUnlimitedTime,
    durationMinutes: state.isUnlimitedTime ? 0 : Math.floor(Number(state.durationMinutes) || 0),
    allowedRanks: [...state.allowedRanks],
    coinFeeEnabled: state.coinFeeEnabled,
    coinFee: state.coinFeeEnabled ? Math.floor(Number(state.coinFee) || 0) : 0,
    tn: state.tn,
    ds: state.ds,
    tln: state.tln,
    tnCount: state.tnCount,
    dsCount: state.dsCount,
    tlnCount: state.tlnCount,
    selectionConfig: {
      tnCount: state.tnCount,
      dsCount: state.dsCount,
      tlnCount: state.tlnCount,
      tnSelectedIds: state.tnSelectedIds,
      dsSelectedIds: state.dsSelectedIds,
      tlnSelectedIds: state.tlnSelectedIds,
    },
  };
}

// --- Navigation & Tabs ---
function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.ec-tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.getElementById('tab-wizard').classList.toggle('hidden', tab !== 'wizard');
  document.getElementById('tab-manage').classList.toggle('hidden', tab !== 'manage');
  document.getElementById('tab-ledger').classList.toggle('hidden', tab !== 'ledger');
  if (tab === 'manage') loadManagedExams();
  if (tab === 'ledger') loadTransactions();
}

function goToStep(step) {
  const target = Math.max(1, Math.min(6, step));
  if (target >= 2 && target !== currentStep) {
    // Allow visiting steps freely, warn if no questions yet
    if (state.tn.length + state.ds.length + state.tln.length === 0 && target > 2) {
      showBanner('Vui lòng nhập và phân tích đề thi (Bước 1) trước khi chuyển sang bước thiết lập.', 'warning');
      return;
    }
  }
  currentStep = target;
  document.querySelectorAll('[data-step-panel]').forEach((panel) => {
    panel.classList.toggle('hidden', Number(panel.dataset.stepPanel) !== currentStep);
  });
  document.querySelectorAll('.ec-step-item').forEach((btn) => {
    const s = Number(btn.dataset.step);
    btn.classList.toggle('active', s === currentStep);
    btn.classList.toggle('done', s < currentStep);
  });
  document.getElementById('wizard-progress-fill').style.width = `${(currentStep / 6) * 100}%`;
  document.getElementById('btn-prev-step').disabled = currentStep === 1;
  document.getElementById('btn-next-step').classList.toggle('hidden', currentStep === 6);

  if (currentStep === 2) renderStep2();
  if (currentStep === 3) renderStep3();
  if (currentStep === 4) renderStep4();
  if (currentStep === 5) renderStep5();
  if (currentStep === 6) renderStep6();
}

// --- Step 1: Import TXT / PDF ---
function renderIssues(containerId, errors = [], warnings = []) {
  const box = document.getElementById(containerId);
  box.replaceChildren();
  const items = [
    ...errors.map((e) => ({ kind: 'error', item: e })),
    ...warnings.map((w) => ({ kind: 'warning', item: w })),
  ];
  if (items.length === 0) {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  for (const { kind, item } of items) {
    const prefix = [];
    if (item.line) prefix.push(`Dòng ${item.line}`);
    if (item.section) prefix.push(`#${item.section}`);
    if (item.questionNumber) prefix.push(`Câu ${item.questionNumber}`);
    const label = prefix.length ? `[${prefix.join(' • ')}] ` : '';
    box.appendChild(
      el('div', {
        className: `ec-issue-item ${kind}`,
        text: `${label}${item.message}`,
      })
    );
  }
}

async function handleParseTxt() {
  const raw = document.getElementById('txt-editor').value;
  if (!raw.trim()) {
    showBanner('Vui lòng nhập hoặc tải file .txt trước khi phân tích.', 'warning');
    return;
  }
  const btn = document.getElementById('btn-parse-txt');
  btn.disabled = true;
  showBanner('');
  try {
    const res = await apiFetch('/api/exams/admin/parse-txt', {
      method: 'POST',
      body: JSON.stringify({ text: raw }),
    });
    const parsed = res.parsed;
    state.sourceType = 'txt';
    state.parseErrors = parsed.errors || [];
    state.warnings = parsed.warnings || [];
    renderIssues('txt-parse-issues', state.parseErrors, state.warnings);

    if (parsed.title) state.title = parsed.title;
    state.tn = Array.isArray(parsed.tn) ? parsed.tn : [];
    state.ds = Array.isArray(parsed.ds) ? parsed.ds : [];
    state.tln = Array.isArray(parsed.tln) ? parsed.tln : [];
    state.tnCount = state.tn.length;
    state.dsCount = state.ds.length;
    state.tlnCount = state.tln.length;
    syncSectionDefaults();

    if (state.parseErrors.length > 0) {
      showBanner(
        `Phát hiện ${state.parseErrors.length} lỗi cú pháp TXT. Vui lòng xem chi tiết bên dưới và sửa trước khi xuất bản.`,
        'error'
      );
      return;
    }

    const total = state.tn.length + state.ds.length + state.tln.length;
    const missing = parsed.summary?.missingAnswersCount || 0;
    showBanner(
      `Đã phân tích thành công ${total} câu (${state.tn.length} TN, ${state.ds.length} Đ/S, ${state.tln.length} TLN)` +
        (missing > 0 ? `. Có ${missing} câu chưa có đáp án đã được đánh dấu.` : '.'),
      missing > 0 ? 'warning' : 'success'
    );
    goToStep(2);
  } catch (err) {
    showBanner(err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

async function handleParsePdf() {
  if (!selectedPdfFile) {
    showBanner('Vui lòng chọn file PDF trước khi phân tích.', 'warning');
    return;
  }
  if (selectedPdfFile.size > 10 * 1024 * 1024) {
    showBanner('File PDF vượt quá giới hạn 10 MB.', 'error');
    return;
  }

  const btn = document.getElementById('btn-parse-pdf');
  const progress = document.getElementById('pdf-progress-text');
  btn.disabled = true;
  progress.textContent = 'Đang tải PDF lên máy chủ & phân tích bằng Gemini AI Vision...';
  showBanner('');

  try {
    const pdfBase64 = await fileToBase64(selectedPdfFile);
    const mode = document.getElementById('pdf-mode-select').value;
    const allowAiInference = document.getElementById('pdf-allow-ai-infer').checked;
    const res = await apiFetch('/api/exams/admin/parse-pdf', {
      method: 'POST',
      body: JSON.stringify({
        pdfBase64,
        mode,
        allowAiInference,
      }),
    });
    const parsed = res.parsed;
    state.sourceType = 'pdf';
    if (parsed.title) state.title = parsed.title;
    state.tn = Array.isArray(parsed.tn) ? parsed.tn : [];
    state.ds = Array.isArray(parsed.ds) ? parsed.ds : [];
    state.tln = Array.isArray(parsed.tln) ? parsed.tln : [];
    state.tnCount = state.tn.length;
    state.dsCount = state.ds.length;
    state.tlnCount = state.tln.length;
    state.parseErrors = [];
    state.warnings = parsed.warnings || [];
    syncSectionDefaults();

    const s = parsed.summary || {};
    showBanner(
      `Đã trích xuất PDF: ${s.totalCount || 0} câu (${s.documentAnswersCount || 0} đáp án từ tài liệu, ${s.aiInferredAnswersCount || 0} AI suy luận, ${s.missingAnswersCount || 0} chưa có đáp án).`,
      (s.aiInferredAnswersCount > 0 || s.missingAnswersCount > 0 || s.visualQuestionsCount > 0) ? 'warning' : 'success'
    );
    goToStep(2);
  } catch (err) {
    showBanner(err.message, 'error');
  } finally {
    btn.disabled = false;
    progress.textContent = '';
  }
}

// --- Step 2: Review & Edit ---
function renderStep2() {
  document.getElementById('exam-title-input').value = state.title;
  const all = [...state.tn, ...state.ds, ...state.tln];
  const docAns = all.filter((q) => q.answerSource === 'document').length;
  const aiAns = all.filter((q) => q.answerSource === 'ai_inferred').length;
  const missingAns = all.filter((q) => q.answerSource === 'missing').length;

  const statsBox = document.getElementById('step2-stats');
  statsBox.replaceChildren(
    statBox('Tổng số câu', `${all.length} (${state.tn.length} TN · ${state.ds.length} Đ/S · ${state.tln.length} TLN)`),
    statBox('Từ tài liệu', String(docAns)),
    statBox('AI suy luận', String(aiAns)),
    statBox('Chưa có đáp án', String(missingAns))
  );

  renderIssues('step2-warnings', state.parseErrors, state.warnings);

  const container = document.getElementById('questions-editor-list');
  container.replaceChildren();

  const entries = [
    ...state.tn.map((q, idx) => ({ type: 'TN', q, idx })),
    ...state.ds.map((q, idx) => ({ type: 'DS', q, idx })),
    ...state.tln.map((q, idx) => ({ type: 'TLN', q, idx })),
  ].filter(({ type, q }) => {
    if (qFilter === 'all') return true;
    if (qFilter === 'review') return q.needsReview || q.answerSource !== 'document';
    return type === qFilter;
  });

  if (entries.length === 0) {
    container.appendChild(
      el('div', { className: 'ec-hint', style: 'text-align:center; padding:24px;' }, [
        'Không có câu hỏi nào trong bộ lọc hiện tại.',
      ])
    );
    return;
  }

  for (const { type, q, idx } of entries) {
    container.appendChild(buildQuestionEditorCard(type, q, idx));
  }
}

function statBox(label, value) {
  return el('div', { className: 'ec-stat-box' }, [
    el('span', { className: 'ec-stat-label', text: label }),
    el('span', { className: 'ec-stat-val', text: value }),
  ]);
}

function buildQuestionEditorCard(type, q, idx) {
  const needsRev = q.needsReview || q.answerSource !== 'document';
  const card = el('div', { className: `ec-q-card${needsRev ? ' needs-review' : ''}` });

  const deleteBtn = el('button', {
    type: 'button',
    className: 'ec-btn ec-btn-sm ec-btn-danger',
    title: 'Xoá câu hỏi này',
    onclick: () => {
      if (type === 'TN') state.tn.splice(idx, 1);
      else if (type === 'DS') state.ds.splice(idx, 1);
      else state.tln.splice(idx, 1);
      syncSectionDefaults();
      renderStep2();
    },
  }, [el('i', { className: 'fa-solid fa-trash' }), 'Xoá']);

  const badgeSlot = el('span', {}, [answerBadge(q.answerSource)]);

  const header = el('div', { className: 'ec-q-head' }, [
    el('div', { className: 'ec-q-title' }, [
      el('span', { className: 'ec-badge ec-badge-info', text: `${type} • Câu ${q.number}` }),
      badgeSlot,
      q.pageNumber ? el('span', { className: 'ec-hint', text: `Trang ${q.pageNumber}` }) : null,
    ]),
    deleteBtn,
  ]);
  card.appendChild(header);

  if (q.reviewNote) {
    card.appendChild(
      el('div', {
        className: 'ec-issue-item warning',
        text: q.reviewNote,
      })
    );
  }

  // Question stem
  const stemInput = el('textarea', {
    className: 'ec-textarea short',
    placeholder: 'Nội dung câu hỏi...',
    oninput: (e) => {
      q.question = e.target.value;
    },
  });
  stemInput.value = q.question || '';
  card.appendChild(el('div', { className: 'ec-field' }, [el('label', { className: 'ec-label', text: 'Nội dung câu hỏi' }), stemInput]));

  // Options / Statements / Answer
  if (type === 'TN') {
    const letters = ['A', 'B', 'C', 'D'];
    q.options = Array.isArray(q.options) ? q.options : ['', '', '', ''];
    for (let i = 0; i < 4; i++) {
      const optInput = el('input', {
        type: 'text',
        className: 'ec-input',
        value: q.options[i] || '',
        placeholder: `Phương án ${letters[i]}`,
        oninput: (e) => { q.options[i] = e.target.value; },
      });
      card.appendChild(
        el('div', { className: 'ec-opt-row' }, [
          el('span', { className: 'ec-opt-key', text: letters[i] }),
          optInput,
        ])
      );
    }

    const ansSel = el('select', {
      className: 'ec-select',
      onchange: (e) => {
        const val = e.target.value;
        if (!val) {
          q.answer = null;
          q.answerSource = 'missing';
          q.needsReview = true;
        } else {
          q.answer = val;
          q.answerSource = 'document';
          q.needsReview = false;
        }
        badgeSlot.replaceChildren(answerBadge(q.answerSource));
      },
    }, [
      el('option', { value: '', text: '-- Chưa có đáp án --' }),
      ...letters.map((l) => el('option', { value: l, text: `Đáp án ${l}` })),
    ]);
    ansSel.value = q.answer || '';
    card.appendChild(el('div', { className: 'ec-field', style: 'max-width:240px;' }, [
      el('label', { className: 'ec-label', text: 'Đáp án đúng' }),
      ansSel,
    ]));
  } else if (type === 'DS') {
    const keys = ['a', 'b', 'c', 'd'];
    q.statements = Array.isArray(q.statements) ? q.statements : ['', '', '', ''];
    const curAns = Array.isArray(q.answer) && q.answer.length === 4 ? q.answer : [null, null, null, null];

    for (let i = 0; i < 4; i++) {
      const stInput = el('input', {
        type: 'text',
        className: 'ec-input',
        value: q.statements[i] || '',
        placeholder: `Phát biểu ${keys[i]})`,
        oninput: (e) => { q.statements[i] = e.target.value; },
      });
      const stSel = el('select', {
        className: 'ec-select',
        onchange: (e) => {
          const v = e.target.value;
          const next = Array.isArray(q.answer) && q.answer.length === 4 ? [...q.answer] : [null, null, null, null];
          next[i] = v === 'D' ? true : v === 'S' ? false : null;
          if (next.every((x) => typeof x === 'boolean')) {
            q.answer = next;
            q.answerSource = 'document';
            q.needsReview = false;
          } else {
            q.answer = next.some((x) => typeof x === 'boolean') ? next.map((x) => Boolean(x)) : null;
            q.answerSource = 'missing';
            q.needsReview = true;
          }
          badgeSlot.replaceChildren(answerBadge(q.answerSource));
        },
      }, [
        el('option', { value: '', text: 'Chưa có' }),
        el('option', { value: 'D', text: 'Đúng (D)' }),
        el('option', { value: 'S', text: 'Sai (S)' }),
      ]);
      stSel.value = curAns[i] === true ? 'D' : curAns[i] === false ? 'S' : '';
      card.appendChild(
        el('div', { className: 'ec-opt-row ds-row' }, [
          el('span', { className: 'ec-opt-key', text: `${keys[i]})` }),
          stInput,
          stSel,
        ])
      );
    }
  } else {
    const tlnAnsInput = el('input', {
      type: 'text',
      className: 'ec-input',
      value: q.answer ?? '',
      placeholder: 'Nhập đáp án trả lời ngắn (để trống nếu chưa có)...',
      oninput: (e) => {
        const v = e.target.value.trim();
        if (v) {
          q.answer = v;
          q.answerSource = 'document';
          q.needsReview = false;
        } else {
          q.answer = null;
          q.answerSource = 'missing';
          q.needsReview = true;
        }
        badgeSlot.replaceChildren(answerBadge(q.answerSource));
      },
    });
    card.appendChild(el('div', { className: 'ec-field', style: 'max-width:340px;' }, [
      el('label', { className: 'ec-label', text: 'Đáp án đúng' }),
      tlnAnsInput,
    ]));
  }

  // Explanation
  const expInput = el('textarea', {
    className: 'ec-textarea short',
    placeholder: 'Hướng dẫn giải (không bắt buộc)...',
    oninput: (e) => { q.explanation = e.target.value; },
  });
  expInput.value = q.explanation || '';
  card.appendChild(el('div', { className: 'ec-field' }, [el('label', { className: 'ec-label', text: 'Hướng dẫn giải' }), expInput]));

  // Optional Image Attachment
  const imgWrap = el('div', { style: 'display:flex; flex-direction:column; gap:8px;' });
  const renderImgControls = () => {
    imgWrap.replaceChildren();
    if (isSafeImg(q.image)) {
      imgWrap.appendChild(el('img', { src: q.image, alt: `Ảnh câu ${q.number}`, className: 'ec-q-img-preview' }));
    }
    const fileInput = el('input', {
      type: 'file',
      accept: 'image/png,image/jpeg,image/webp,image/gif',
      className: 'hidden',
      onchange: async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const dataUrl = await compressImageToDataUrl(file);
          q.image = dataUrl;
          renderImgControls();
        } catch (err) {
          showBanner(err.message, 'error');
        }
      },
    });
    const row = el('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; align-items:center;' }, [
      el('label', { className: 'ec-btn ec-btn-sm', style: 'cursor:pointer;' }, [
        el('i', { className: 'fa-regular fa-image' }),
        q.image ? 'Đổi ảnh đính kèm' : 'Đính kèm ảnh / biểu đồ',
        fileInput,
      ]),
      q.image
        ? el('button', {
            type: 'button',
            className: 'ec-btn ec-btn-sm ec-btn-danger',
            onclick: () => { q.image = ''; renderImgControls(); },
          }, ['Gỡ ảnh'])
        : null,
    ]);
    imgWrap.appendChild(row);
  };
  renderImgControls();
  card.appendChild(imgWrap);

  return card;
}

// --- Step 3: Subject & Category ---
function renderStep3() {
  const subGrid = document.getElementById('subject-picker');
  subGrid.replaceChildren(
    ...subjects.map((s) =>
      el('button', {
        type: 'button',
        className: `ec-choice-card${state.subject === s.slug ? ' selected' : ''}`,
        onclick: () => { state.subject = s.slug; renderStep3(); },
      }, [
        el('i', { className: s.icon }),
        el('span', { text: s.name }),
      ])
    )
  );

  const catGrid = document.getElementById('category-picker');
  catGrid.replaceChildren(
    ...categories.map((c) =>
      el('button', {
        type: 'button',
        className: `ec-choice-card${state.category === c.key ? ' selected' : ''}`,
        onclick: () => { state.category = c.key; renderStep3(); },
      }, [
        el('span', { text: c.label }),
      ])
    )
  );

  document.getElementById('exam-desc-input').value = state.description || '';
}

// --- Step 4: Timer & Section Counts ---
function renderStep4() {
  const unlim = document.getElementById('unlimited-time-toggle');
  unlim.checked = state.isUnlimitedTime;
  document.getElementById('duration-minutes-wrap').classList.toggle('hidden', state.isUnlimitedTime);
  document.getElementById('duration-minutes-input').value = state.durationMinutes || 45;

  const setupSection = (label, list, countKey, selKey) => {
    document.getElementById(`avail-${label}`).textContent = String(list.length);
    const input = document.getElementById(`count-${label}-input`);
    input.max = String(list.length);
    input.value = String(state[countKey]);

    const pickWrap = document.getElementById(`pick-${label}-wrap`);
    const targetSpan = document.getElementById(`pick-${label}-target`);
    const pickList = document.getElementById(`pick-${label}-list`);

    const needPick = state[countKey] > 0 && state[countKey] < list.length;
    pickWrap.classList.toggle('hidden', !needPick);
    if (needPick) {
      targetSpan.textContent = String(state[countKey]);
      pickList.replaceChildren(
        ...list.map((q) => {
          const checked = state[selKey].includes(q.id);
          const cb = el('input', {
            type: 'checkbox',
            checked,
            onchange: () => {
              const cur = new Set(state[selKey]);
              if (cb.checked) {
                if (cur.size >= state[countKey]) {
                  cb.checked = false;
                  showBanner(`Bạn đã chọn đủ ${state[countKey]} câu. Hãy bỏ chọn câu khác trước.`, 'warning');
                  return;
                }
                cur.add(q.id);
              } else {
                cur.delete(q.id);
              }
              state[selKey] = list.map((x) => x.id).filter((id) => cur.has(id));
            },
          });
          return el('label', { className: 'ec-pick-item' }, [
            cb,
            el('span', { text: `Câu ${q.number}: ${(q.question || '').slice(0, 72)}` }),
          ]);
        })
      );
    }
  };

  setupSection('tn', state.tn, 'tnCount', 'tnSelectedIds');
  setupSection('ds', state.ds, 'dsCount', 'dsSelectedIds');
  setupSection('tln', state.tln, 'tlnCount', 'tlnSelectedIds');
}

// --- Step 5: Rank Permissions & Coins Fee ---
function renderStep5() {
  document.querySelectorAll('[data-rank-card]').forEach((label) => {
    const cb = label.querySelector('input[type="checkbox"]');
    const isSelected = state.allowedRanks.includes(cb.value);
    cb.checked = isSelected;
    label.classList.toggle('selected', isSelected);
  });
  const feeToggle = document.getElementById('coin-fee-toggle');
  feeToggle.checked = state.coinFeeEnabled;
  document.getElementById('coin-fee-amount-wrap').classList.toggle('hidden', !state.coinFeeEnabled);
  document.getElementById('coin-fee-input').value = state.coinFee || 5;
}

// --- Step 6: Preview & Publish ---
function getSelectedQuestions(list, selectedIds, count) {
  if (Array.isArray(selectedIds) && selectedIds.length > 0) {
    const map = new Map(list.map((q) => [q.id, q]));
    return selectedIds.map((id) => map.get(id)).filter(Boolean);
  }
  return list.slice(0, count);
}

function renderStep6() {
  const actTn = getSelectedQuestions(state.tn, state.tnSelectedIds, state.tnCount);
  const actDs = getSelectedQuestions(state.ds, state.dsSelectedIds, state.dsCount);
  const actTln = getSelectedQuestions(state.tln, state.tlnSelectedIds, state.tlnCount);
  const allActive = [...actTn, ...actDs, ...actTln];

  document.getElementById('preview-summary-box').replaceChildren(
    statBox('Tổng câu sử dụng', `${allActive.length} (${actTn.length} TN · ${actDs.length} Đ/S · ${actTln.length} TLN)`),
    statBox('Thời gian', state.isUnlimitedTime ? 'Không giới hạn' : `${state.durationMinutes} phút`),
    statBox('Rank cho phép', state.allowedRanks.join(', ') || 'Chưa chọn'),
    statBox('Phí tham gia', state.coinFeeEnabled ? `${state.coinFee.toLocaleString('vi-VN')} coins` : 'Miễn phí')
  );

  document.getElementById('preview-meta-details').replaceChildren(
    el('div', {}, [el('strong', { text: 'Tiêu đề: ' }), state.title || '(Chưa nhập tiêu đề)']),
    el('div', {}, [el('strong', { text: 'Môn học: ' }), `${subjectLabel(state.subject)} · `, el('strong', { text: 'Danh mục: ' }), categoryLabel(state.category)]),
    state.description ? el('div', {}, [el('strong', { text: 'Mô tả: ' }), state.description]) : null,
    el('div', {}, [
      el('strong', { text: 'Trạng thái hiện tại: ' }),
      state.status === 'published' ? 'Đã xuất bản' : 'Bản nháp (xem trước)',
    ])
  );

  const missing = allActive.filter((q) => q.answerSource === 'missing').length;
  const aiCount = allActive.filter((q) => q.answerSource === 'ai_inferred').length;
  const warnings = [];
  if (missing > 0) warnings.push({ message: `Có ${missing} câu đang sử dụng chưa có đáp án. Các câu này sẽ không tính điểm tự động khi học sinh nộp bài.` });
  if (aiCount > 0) warnings.push({ message: `Có ${aiCount} câu có đáp án do AI suy luận. Hãy rà soát lại trước khi xuất bản chính thức.` });
  renderIssues('preview-warnings', [], warnings);

  const pList = document.getElementById('preview-questions-list');
  pList.replaceChildren();
  const appendSection = (label, list, kind) => {
    for (const q of list) {
      let ansText = 'Chưa có đáp án';
      if (q.answerSource !== 'missing' && q.answer !== null && q.answer !== '') {
        ansText = kind === 'DS' && Array.isArray(q.answer)
          ? q.answer.map((v, i) => `${['a', 'b', 'c', 'd'][i]}:${v ? 'Đ' : 'S'}`).join(' · ')
          : String(q.answer);
      }
      const box = el('div', { className: 'ec-preview-q' }, [
        el('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; align-items:center;' }, [
          el('span', { className: 'ec-badge ec-badge-info', text: `${label} • Câu ${q.number}` }),
          answerBadge(q.answerSource),
        ]),
        el('div', { style: 'font-weight:700;', text: q.question }),
        isSafeImg(q.image) ? el('img', { src: q.image, alt: `Ảnh câu ${q.number}`, className: 'ec-q-img-preview' }) : null,
        kind === 'TN'
          ? el('div', { className: 'ec-grid-2', style: 'gap:6px; font-size:0.82rem;' },
              (q.options || []).map((opt, i) => el('span', { text: `${['A', 'B', 'C', 'D'][i]}. ${opt}` }))
            )
          : null,
        kind === 'DS'
          ? el('div', { style: 'display:flex; flex-direction:column; gap:3px; font-size:0.82rem;' },
              (q.statements || []).map((st, i) => el('span', { text: `${['a', 'b', 'c', 'd'][i]}) ${st}` }))
            )
          : null,
        el('div', { style: 'font-size:0.82rem;' }, [
          el('strong', { text: 'Đáp án: ' }),
          ansText,
        ]),
        q.explanation
          ? el('div', { className: 'ec-hint', text: `Hướng dẫn giải: ${q.explanation}` })
          : null,
      ]);
      pList.appendChild(box);
    }
  };
  appendSection('TN', actTn, 'TN');
  appendSection('Đ/S', actDs, 'DS');
  appendSection('TLN', actTln, 'TLN');

  const previewPlayerLink = document.getElementById('btn-open-preview-player');
  if (state.id) {
    previewPlayerLink.href = `/home/exam.html?id=${encodeURIComponent(state.id)}`;
    previewPlayerLink.classList.remove('hidden');
  } else {
    previewPlayerLink.classList.add('hidden');
  }
}

async function saveExam(targetStatus) {
  if (isSaving) return;
  if (state.allowedRanks.length === 0) {
    showBanner('Vui lòng chọn ít nhất một rank được phép làm bài ở Bước 5.', 'error');
    goToStep(5);
    return;
  }
  isSaving = true;
  const draftBtn = document.getElementById('btn-save-draft');
  const pubBtn = document.getElementById('btn-publish-exam');
  draftBtn.disabled = true;
  pubBtn.disabled = true;
  try {
    const payload = buildApiPayload(targetStatus);
    const res = await apiFetch('/api/exams/admin/save', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    state.id = res.exam.id;
    state.status = res.exam.status;
    document.getElementById('ec-heading').textContent = `Chỉnh sửa: ${state.title}`;
    renderStep6();
    showBanner(
      targetStatus === 'published'
        ? 'Đã xuất bản đề thi chính thức lên BEOs Study! Đề đã hiển thị trong đúng môn học & danh mục.'
        : 'Đã lưu bản nháp đề thi. Bạn có thể bấm "Mở trang làm bài thử" để kiểm tra trước khi xuất bản.',
      'success'
    );
  } catch (err) {
    showBanner(err.message, 'error');
  } finally {
    isSaving = false;
    draftBtn.disabled = false;
    pubBtn.disabled = false;
  }
}

// --- Tab 2: Manage Exams ---
async function loadManagedExams() {
  const listEl = document.getElementById('manage-exams-list');
  const statsEl = document.getElementById('manage-stats');
  listEl.replaceChildren(el('div', { className: 'ec-hint', text: 'Đang tải danh sách đề thi...' }));
  try {
    const res = await apiFetch('/api/exams/admin/list');
    const st = res.stats || {};
    statsEl.replaceChildren(
      statBox('Tổng số đề', String(st.total || 0)),
      statBox('Đã xuất bản', String(st.published || 0)),
      statBox('Bản nháp', String(st.draft || 0)),
      statBox('Đề có thu Coins', String(st.paid || 0))
    );

    const exams = res.exams || [];
    if (exams.length === 0) {
      listEl.replaceChildren(el('div', { className: 'ec-hint', text: 'Chưa có đề thi nào được tạo.' }));
      return;
    }

    listEl.replaceChildren(
      ...exams.map((ex) =>
        el('div', { className: 'ec-exam-row' }, [
          el('div', { className: 'ec-exam-info' }, [
            el('div', { style: 'font-weight:800; font-size:0.95rem;', text: ex.title }),
            el('div', { className: 'ec-exam-meta' }, [
              el('span', { className: ex.status === 'published' ? 'ec-badge ec-badge-doc' : 'ec-badge ec-badge-ai', text: ex.status === 'published' ? 'Đã xuất bản' : 'Bản nháp' }),
              el('span', { text: `${subjectLabel(ex.subject)} · ${categoryLabel(ex.category)}` }),
              el('span', { text: `${ex.tnCount} TN + ${ex.dsCount} Đ/S + ${ex.tlnCount} TLN` }),
              el('span', { text: ex.isUnlimitedTime ? 'Không giới hạn' : `${ex.durationMinutes} phút` }),
              el('span', { text: `Rank: ${(ex.allowedRanks || []).join(', ')}` }),
              el('span', { text: ex.coinFeeEnabled ? `${ex.coinFee} coins` : 'Miễn phí' }),
            ]),
          ]),
          el('div', { className: 'ec-exam-actions' }, [
            el('a', {
              href: `/home/exam.html?id=${encodeURIComponent(ex.id)}`,
              target: '_blank',
              rel: 'noopener',
              className: 'ec-btn ec-btn-sm',
            }, [el('i', { className: 'fa-solid fa-play' }), 'Xem đề']),
            el('button', {
              type: 'button',
              className: 'ec-btn ec-btn-sm',
              onclick: () => loadExamForEdit(ex.id),
            }, [el('i', { className: 'fa-solid fa-pen' }), 'Sửa']),
            el('button', {
              type: 'button',
              className: `ec-btn ec-btn-sm ${ex.status === 'published' ? 'ec-btn-amber' : 'ec-btn-success'}`,
              onclick: async () => {
                const nextStatus = ex.status === 'published' ? 'draft' : 'published';
                try {
                  await apiFetch('/api/exams/admin/publish', {
                    method: 'POST',
                    body: JSON.stringify({ examId: ex.id, status: nextStatus }),
                  });
                  showBanner(nextStatus === 'published' ? 'Đã xuất bản đề thi.' : 'Đã chuyển đề về bản nháp.', 'success');
                  loadManagedExams();
                } catch (err) {
                  showBanner(err.message, 'error');
                }
              },
            }, [ex.status === 'published' ? 'Ẩn về nháp' : 'Xuất bản']),
            el('button', {
              type: 'button',
              className: 'ec-btn ec-btn-sm ec-btn-danger',
              onclick: async () => {
                if (!confirm(`Xoá vĩnh viễn đề "${ex.title}"?`)) return;
                try {
                  await apiFetch('/api/exams/admin/delete', {
                    method: 'POST',
                    body: JSON.stringify({ examId: ex.id }),
                  });
                  showBanner('Đã xoá đề thi.', 'success');
                  loadManagedExams();
                } catch (err) {
                  showBanner(err.message, 'error');
                }
              },
            }, [el('i', { className: 'fa-solid fa-trash' })]),
          ]),
        ])
      )
    );
  } catch (err) {
    listEl.replaceChildren(el('div', { className: 'ec-issue-item error', text: err.message }));
  }
}

async function loadExamForEdit(examId) {
  try {
    const res = await apiFetch(`/api/exams/admin/get?id=${encodeURIComponent(examId)}`);
    const ex = res.exam;
    const cfg = ex.selectionConfig || {};
    state = {
      id: ex.id,
      clientSaveId: ex.id,
      title: ex.title || '',
      description: ex.description || '',
      subject: ex.subject || 'toan',
      category: ex.category || 'ontap',
      sourceType: ex.sourceType || 'txt',
      status: ex.status || 'draft',
      isUnlimitedTime: Boolean(ex.isUnlimitedTime),
      durationMinutes: Number(ex.durationMinutes) || 45,
      allowedRanks: Array.isArray(ex.allowedRanks) && ex.allowedRanks.length ? ex.allowedRanks : ['STUDENT', 'VIP', 'SVIP'],
      coinFeeEnabled: Boolean(ex.coinFeeEnabled),
      coinFee: Number(ex.coinFee) || 5,
      tn: Array.isArray(ex.tn) ? ex.tn : [],
      ds: Array.isArray(ex.ds) ? ex.ds : [],
      tln: Array.isArray(ex.tln) ? ex.tln : [],
      tnCount: Number(ex.tnCount ?? cfg.tnCount ?? (ex.tn?.length || 0)),
      dsCount: Number(ex.dsCount ?? cfg.dsCount ?? (ex.ds?.length || 0)),
      tlnCount: Number(ex.tlnCount ?? cfg.tlnCount ?? (ex.tln?.length || 0)),
      tnSelectedIds: Array.isArray(cfg.tnSelectedIds) ? cfg.tnSelectedIds : [],
      dsSelectedIds: Array.isArray(cfg.dsSelectedIds) ? cfg.dsSelectedIds : [],
      tlnSelectedIds: Array.isArray(cfg.tlnSelectedIds) ? cfg.tlnSelectedIds : [],
      warnings: [],
      parseErrors: [],
    };
    syncSectionDefaults();
    document.getElementById('ec-heading').textContent = `Chỉnh sửa: ${state.title}`;
    switchTab('wizard');
    goToStep(2);
    showBanner('Đã tải dữ liệu đề thi để chỉnh sửa.', 'info');
  } catch (err) {
    showBanner(err.message, 'error');
  }
}

// --- Tab 3: Coin Transaction Ledger ---
async function loadTransactions() {
  const tbody = document.getElementById('ledger-tbody');
  tbody.replaceChildren(
    el('tr', {}, [el('td', { colSpan: '7', className: 'ec-hint', text: 'Đang tải lịch sử giao dịch...' })])
  );
  try {
    const res = await apiFetch('/api/exams/admin/transactions?limit=150');
    const txs = res.transactions || [];
    if (txs.length === 0) {
      tbody.replaceChildren(
        el('tr', {}, [el('td', { colSpan: '7', className: 'ec-hint', text: 'Chưa có giao dịch coins đề thi nào.' })])
      );
      return;
    }
    tbody.replaceChildren(
      ...txs.map((tx) => {
        const statusMap = {
          charged: 'Đã trừ coins',
          free: 'Miễn phí',
          admin_bypass: 'Admin kiểm thử',
        };
        return el('tr', {}, [
          el('td', { text: formatDateTime(tx.createdAt) }),
          el('td', { text: tx.userEmail || tx.uid || '—' }),
          el('td', { text: tx.examTitle || tx.examId || '—' }),
          el('td', { text: tx.effectiveRank || '—' }),
          el('td', { text: statusMap[tx.status] || tx.status || '—' }),
          el('td', { text: `${Number(tx.amount || 0).toLocaleString('vi-VN')} coins` }),
          el('td', { text: `${Number(tx.balanceBefore || 0).toLocaleString('vi-VN')} → ${Number(tx.balanceAfter || 0).toLocaleString('vi-VN')}` }),
        ]);
      })
    );
  } catch (err) {
    tbody.replaceChildren(
      el('tr', {}, [el('td', { colSpan: '7', className: 'ec-issue-item error', text: err.message })])
    );
  }
}

// --- Bind Events ---
function bindUiEvents() {
  document.querySelectorAll('.ec-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('.ec-step-item').forEach((btn) => {
    btn.addEventListener('click', () => goToStep(Number(btn.dataset.step)));
  });

  document.getElementById('btn-prev-step').addEventListener('click', () => goToStep(currentStep - 1));
  document.getElementById('btn-next-step').addEventListener('click', () => goToStep(currentStep + 1));

  document.getElementById('btn-reset-wizard').addEventListener('click', () => {
    state = createEmptyState();
    selectedPdfFile = null;
    document.getElementById('txt-editor').value = '';
    document.getElementById('pdf-file-input').value = '';
    document.getElementById('pdf-file-label').textContent = 'Chọn file PDF đề thi (tối đa 10 MB)';
    document.getElementById('ec-heading').textContent = 'Tạo đề thi mới';
    renderIssues('txt-parse-issues', [], []);
    showBanner('');
    switchTab('wizard');
    goToStep(1);
  });

  // Import mode switch
  document.querySelectorAll('[data-import-mode]').forEach((card) => {
    card.addEventListener('click', () => {
      const mode = card.dataset.importMode;
      document.querySelectorAll('[data-import-mode]').forEach((c) => c.classList.toggle('active', c.dataset.importMode === mode));
      document.getElementById('import-txt-panel').classList.toggle('hidden', mode !== 'txt');
      document.getElementById('import-pdf-panel').classList.toggle('hidden', mode !== 'pdf');
    });
  });

  // TXT upload & actions
  document.getElementById('txt-file-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    document.getElementById('txt-editor').value = text;
    showBanner(`Đã nạp file "${file.name}". Nhấn "Phân tích nội dung TXT" để tiếp tục.`, 'info');
  });

  document.getElementById('btn-load-sample').addEventListener('click', () => {
    document.getElementById('txt-editor').value = SAMPLE_TXT;
    showBanner('Đã dán đề mẫu chuẩn cú pháp BEOs Study.', 'info');
  });

  document.getElementById('btn-toggle-syntax').addEventListener('click', () => {
    document.getElementById('syntax-guide').classList.toggle('hidden');
  });

  document.getElementById('btn-parse-txt').addEventListener('click', handleParseTxt);

  // PDF upload
  document.getElementById('pdf-file-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0] || null;
    selectedPdfFile = file;
    document.getElementById('pdf-file-label').textContent = file
      ? `Đã chọn: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`
      : 'Chọn file PDF đề thi (tối đa 10 MB)';
  });

  document.getElementById('btn-parse-pdf').addEventListener('click', handleParsePdf);

  // Step 2 bindings
  document.getElementById('exam-title-input').addEventListener('input', (e) => {
    state.title = e.target.value;
  });

  document.querySelectorAll('[data-q-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      qFilter = btn.dataset.qFilter;
      document.querySelectorAll('[data-q-filter]').forEach((b) => {
        b.classList.toggle('ec-btn-primary', b.dataset.qFilter === qFilter);
      });
      renderStep2();
    });
  });

  const addQuestion = (kind) => {
    if (kind === 'TN') {
      const num = state.tn.length + 1;
      state.tn.push({ id: `tn_${Date.now()}_${num}`, number: num, question: '', options: ['', '', '', ''], answer: null, answerSource: 'missing', explanation: '', image: '', needsReview: true, reviewNote: '' });
    } else if (kind === 'DS') {
      const num = state.ds.length + 1;
      state.ds.push({ id: `ds_${Date.now()}_${num}`, number: num, question: '', statements: ['', '', '', ''], answer: null, answerSource: 'missing', explanation: '', image: '', needsReview: true, reviewNote: '' });
    } else {
      const num = state.tln.length + 1;
      state.tln.push({ id: `tln_${Date.now()}_${num}`, number: num, question: '', answer: null, answerSource: 'missing', explanation: '', image: '', needsReview: true, reviewNote: '' });
    }
    syncSectionDefaults();
    renderStep2();
  };
  document.getElementById('btn-add-tn').addEventListener('click', () => addQuestion('TN'));
  document.getElementById('btn-add-ds').addEventListener('click', () => addQuestion('DS'));
  document.getElementById('btn-add-tln').addEventListener('click', () => addQuestion('TLN'));

  // Step 3 bindings
  document.getElementById('exam-desc-input').addEventListener('input', (e) => {
    state.description = e.target.value;
  });

  // Step 4 bindings
  document.getElementById('unlimited-time-toggle').addEventListener('change', (e) => {
    state.isUnlimitedTime = e.target.checked;
    document.getElementById('duration-minutes-wrap').classList.toggle('hidden', state.isUnlimitedTime);
  });
  document.getElementById('duration-minutes-input').addEventListener('input', (e) => {
    state.durationMinutes = Math.max(1, Math.min(600, Math.floor(Number(e.target.value) || 45)));
  });

  const bindCountInput = (label, listKey, countKey, selKey) => {
    document.getElementById(`count-${label}-input`).addEventListener('input', (e) => {
      const max = state[listKey].length;
      const val = Math.max(0, Math.min(max, Math.floor(Number(e.target.value) || 0)));
      state[countKey] = val;
      if (state[selKey].length > val) {
        state[selKey] = state[selKey].slice(0, val);
      } else {
        for (const q of state[listKey]) {
          if (state[selKey].length >= val) break;
          if (!state[selKey].includes(q.id)) state[selKey].push(q.id);
        }
      }
      renderStep4();
    });
  };
  bindCountInput('tn', 'tn', 'tnCount', 'tnSelectedIds');
  bindCountInput('ds', 'ds', 'dsCount', 'dsSelectedIds');
  bindCountInput('tln', 'tln', 'tlnCount', 'tlnSelectedIds');

  // Step 5 bindings
  document.querySelectorAll('[data-rank-card] input[type="checkbox"]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const chosen = [];
      document.querySelectorAll('[data-rank-card] input[type="checkbox"]').forEach((item) => {
        if (item.checked) chosen.push(item.value);
      });
      state.allowedRanks = chosen;
      renderStep5();
    });
  });

  document.getElementById('coin-fee-toggle').addEventListener('change', (e) => {
    state.coinFeeEnabled = e.target.checked;
    document.getElementById('coin-fee-amount-wrap').classList.toggle('hidden', !state.coinFeeEnabled);
  });
  document.getElementById('coin-fee-input').addEventListener('input', (e) => {
    state.coinFee = Math.max(1, Math.min(100000, Math.floor(Number(e.target.value) || 5)));
  });

  // Step 6 bindings
  document.getElementById('btn-save-draft').addEventListener('click', () => saveExam('draft'));
  document.getElementById('btn-publish-exam').addEventListener('click', () => saveExam('published'));

  // Manage & Ledger refresh
  document.getElementById('btn-refresh-exams').addEventListener('click', loadManagedExams);
  document.getElementById('btn-refresh-ledger').addEventListener('click', loadTransactions);
}

async function loadConfig() {
  try {
    const res = await fetch('/api/exams/config');
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      if (Array.isArray(data.subjects) && data.subjects.length) subjects = data.subjects;
      if (Array.isArray(data.categories) && data.categories.length) categories = data.categories;
      pdfEnabledOnServer = Boolean(data.pdfEnabled);
      const note = document.getElementById('pdf-status-note');
      if (!pdfEnabledOnServer) {
        note.className = 'ec-banner warning';
        note.replaceChildren(
          el('i', { className: 'fa-solid fa-triangle-exclamation', style: 'margin-top:2px;' }),
          el('span', {
            text: 'Chưa phát hiện GEMINI_API_KEY trên máy chủ. Để dùng chức năng phân tích PDF bằng AI Vision, vui lòng thêm GEMINI_API_KEY vào biến môi trường máy chủ (hoặc Settings > Secrets). Nhập bằng TXT vẫn hoạt động bình thường.',
          })
        );
      } else {
        note.classList.add('hidden');
      }
    }
  } catch {
    // Keep defaults silently
  }
}

bindUiEvents();

setPersistence(auth, browserLocalPersistence)
  .catch(() => {})
  .finally(() => {
    onAuthStateChanged(auth, async (user) => {
      if (user && isSessionExpired(user)) {
        clearSessionLogin();
        await signOut(auth).catch(() => {});
        return;
      }
      if (!user) clearSessionLogin();
      currentUser = user;
      if (!user) {
        showGate('login');
        return;
      }
      showGate('loading');
      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/giftcode/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok || data.isAdmin !== true) {
          document.getElementById('denied-title').textContent = 'Không có quyền truy cập';
          document.getElementById('denied-message').textContent =
            data.error || 'Chỉ tài khoản quản trị (Admin/Teacher) mới được truy cập trang tạo đề thi.';
          document.getElementById('current-uid-box').textContent = `UID: ${user.uid}`;
          showGate('denied');
          return;
        }
        await loadConfig();
        showGate('app');
        goToStep(1);
        const editId = new URLSearchParams(window.location.search).get('edit');
        if (editId) loadExamForEdit(editId);
      } catch {
        document.getElementById('denied-title').textContent = 'Lỗi kết nối máy chủ';
        document.getElementById('denied-message').textContent = 'Vui lòng kiểm tra kết nối mạng và tải lại trang.';
        document.getElementById('current-uid-box').textContent = `UID: ${user.uid}`;
        showGate('denied');
      }
    });
  });
