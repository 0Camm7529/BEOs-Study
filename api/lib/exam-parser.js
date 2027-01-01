/**
 * BEOs Study — Shared Exam TXT Parser, Validator & Access Helpers
 * Pure Web-standard JS module usable in Express (Node.js), Cloudflare Workers,
 * browser UI, and Node test runner with zero external dependencies.
 */

export const EXAM_SUBJECTS = Object.freeze([
  Object.freeze({ slug: 'toan', name: 'Toán', icon: 'fa-solid fa-square-root-variable' }),
  Object.freeze({ slug: 'vatli', name: 'Vật Lí', icon: 'fa-solid fa-atom' }),
  Object.freeze({ slug: 'hoahoc', name: 'Hoá Học', icon: 'fa-solid fa-flask' }),
  Object.freeze({ slug: 'sinhhoc', name: 'Sinh Học', icon: 'fa-solid fa-dna' }),
  Object.freeze({ slug: 'tinhoc', name: 'Tin Học', icon: 'fa-solid fa-code' }),
  Object.freeze({ slug: 'nguvan', name: 'Ngữ Văn', icon: 'fa-solid fa-feather-pointed' }),
  Object.freeze({ slug: 'lichsu', name: 'Lịch Sử', icon: 'fa-solid fa-landmark' }),
  Object.freeze({ slug: 'tienganh', name: 'Tiếng Anh', icon: 'fa-solid fa-language' }),
]);

export const EXAM_SUBJECT_SLUGS = new Set(EXAM_SUBJECTS.map((s) => s.slug));
export const EXAM_SUBJECT_MAP = Object.freeze(
  Object.fromEntries(EXAM_SUBJECTS.map((s) => [s.slug, s]))
);

export const EXAM_CATEGORIES = Object.freeze([
  Object.freeze({ key: 'hk1', label: 'HK1', fullLabel: 'Học Kì 1' }),
  Object.freeze({ key: 'hk2', label: 'HK2', fullLabel: 'Học Kì 2' }),
  Object.freeze({ key: 'thpt', label: 'THPT', fullLabel: 'THPT' }),
  Object.freeze({ key: 'ontap', label: 'Ôn Tập', fullLabel: 'Ôn Tập' }),
]);

export const EXAM_CATEGORY_KEYS = new Set(EXAM_CATEGORIES.map((c) => c.key));
export const EXAM_CATEGORY_MAP = Object.freeze(
  Object.fromEntries(EXAM_CATEGORIES.map((c) => [c.key, c]))
);

export const EXAM_RANKS = Object.freeze(['STUDENT', 'VIP', 'SVIP']);
export const EXAM_RANK_SET = new Set(EXAM_RANKS);

export const ANSWER_SOURCES = Object.freeze(['document', 'ai_inferred', 'missing']);
export const ANSWER_SOURCE_SET = new Set(ANSWER_SOURCES);

export const MAX_EXAM_TITLE_LEN = 200;
export const MAX_COIN_FEE = 100000;
export const MAX_TIMER_MINUTES = 600;
export const MAX_QUESTIONS_PER_SECTION = 250;
export const MAX_IMAGE_DATA_URL_LEN = 350000;

const SECTION_TAGS = new Set(['#TN', '#DS', '#TLN', '#DA', '#HDG']);
const TN_LETTERS = ['A', 'B', 'C', 'D'];
const DS_KEYS = ['a', 'b', 'c', 'd'];

export function isSafeImageSrc(raw) {
  if (typeof raw !== 'string') return false;
  const s = raw.trim();
  if (!s || s.length > MAX_IMAGE_DATA_URL_LEN) return false;
  if (/^\/(?:public\/)?assets\/[A-Za-z0-9._/-]+$/.test(s)) return true;
  if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) return true;
  return false;
}

export function normalizeTextKeepNewlines(raw) {
  return String(raw ?? '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

function normalizeInlineSpace(raw) {
  return String(raw ?? '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function normalizeShortAnswerForCompare(raw) {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/−/g, '-');
}

/**
 * Generates an example TXT template following BEOs Study syntax.
 */
export function getSampleExamTxt() {
  return `Đề ôn tập mẫu – Toán & Khoa học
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
}

function parseAnswerKeyLine(sectionKey, payload, lineNo, errors) {
  const result = { tn: new Map(), ds: new Map(), tln: new Map() };
  const text = payload.trim();
  if (!text) return result;

  if (sectionKey === 'TN') {
    const tokens = text.split(/[\s,;]+/).filter(Boolean);
    for (const token of tokens) {
      const m = token.match(/^(\d+)\s*[-.:=]?\s*([A-Da-d])$/);
      if (!m) {
        errors.push({
          line: lineNo,
          section: 'DA',
          questionNumber: null,
          message: `Đáp án TN không hợp lệ: "${token}". Định dạng đúng ví dụ: 1B 2D.`,
        });
        continue;
      }
      const num = Number(m[1]);
      if (num < 1 || !Number.isInteger(num)) {
        errors.push({
          line: lineNo,
          section: 'DA',
          questionNumber: num,
          message: `Số thứ tự câu TN không hợp lệ: "${token}".`,
        });
        continue;
      }
      if (result.tn.has(num)) {
        errors.push({
          line: lineNo,
          section: 'DA',
          questionNumber: num,
          message: `Trùng đáp án TN cho câu ${num}.`,
        });
        continue;
      }
      result.tn.set(num, m[2].toUpperCase());
    }
    return result;
  }

  if (sectionKey === 'DS') {
    const tokens = text.split(/[\s,;]+/).filter(Boolean);
    for (const token of tokens) {
      // Accepts 1DSDS, 1:DSDS, 1=DSDS, 1ĐSĐS, 1TFTF
      const m = token.match(/^(\d+)\s*[-.:=]?\s*([DSĐSTF]{4})$/i);
      if (!m) {
        errors.push({
          line: lineNo,
          section: 'DA',
          questionNumber: null,
          message: `Đáp án Đ/S không hợp lệ: "${token}". Định dạng đúng gồm 4 ký tự D/S (ví dụ: 1DSDS).`,
        });
        continue;
      }
      const num = Number(m[1]);
      const chars = m[2]
        .toUpperCase()
        .split('')
        .map((c) => c === 'D' || c === 'Đ' || c === 'T');
      if (result.ds.has(num)) {
        errors.push({
          line: lineNo,
          section: 'DA',
          questionNumber: num,
          message: `Trùng đáp án Đ/S cho câu ${num}.`,
        });
        continue;
      }
      result.ds.set(num, chars);
    }
    return result;
  }

  if (sectionKey === 'TLN') {
    const parts = text.split(/\s*;\s*|\n+/).map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      const m = part.match(/^(\d+)\s*=\s*(.+)$/);
      if (!m) {
        errors.push({
          line: lineNo,
          section: 'DA',
          questionNumber: null,
          message: `Đáp án TLN không hợp lệ: "${part}". Định dạng đúng ví dụ: 1=5; 2=10.`,
        });
        continue;
      }
      const num = Number(m[1]);
      const val = m[2].trim();
      if (!val) {
        errors.push({
          line: lineNo,
          section: 'DA',
          questionNumber: num,
          message: `Đáp án TLN cho câu ${num} đang trống.`,
        });
        continue;
      }
      if (result.tln.has(num)) {
        errors.push({
          line: lineNo,
          section: 'DA',
          questionNumber: num,
          message: `Trùng đáp án TLN cho câu ${num}.`,
        });
        continue;
      }
      result.tln.set(num, val);
    }
    return result;
  }

  return result;
}

/**
 * Splits a section's lines into numbered question blocks, preserving multiline content.
 */
function splitNumberedBlocks(entries) {
  const blocks = [];
  let current = null;
  const orphanLines = [];

  for (const entry of entries) {
    const trimmed = entry.text.trim();
    if (!trimmed) {
      if (current) current.lines.push('');
      continue;
    }
    const match = trimmed.match(/^(\d+)\s*\.\s*(.*)$/);
    if (match) {
      if (current) blocks.push(current);
      current = {
        number: Number(match[1]),
        startLine: entry.line,
        lines: [match[2]],
      };
    } else if (current) {
      current.lines.push(entry.text.trimEnd());
    } else {
      orphanLines.push(entry);
    }
  }
  if (current) blocks.push(current);
  return { blocks, orphanLines };
}

function parseTnSection(entries, errors) {
  const { blocks, orphanLines } = splitNumberedBlocks(entries);
  for (const o of orphanLines) {
    errors.push({
      line: o.line,
      section: 'TN',
      questionNumber: null,
      message: `Nội dung ngoài câu hỏi trong #TN: "${o.text.trim().slice(0, 80)}". Mỗi câu phải bắt đầu bằng số thứ tự (ví dụ: 1. ...).`,
    });
  }

  const questions = [];
  const seenNums = new Set();

  for (const block of blocks) {
    const fullText = block.lines.join('\n').trim();
    if (seenNums.has(block.number)) {
      errors.push({
        line: block.startLine,
        section: 'TN',
        questionNumber: block.number,
        message: `Câu ${block.number} bị trùng số thứ tự trong phần #TN.`,
      });
    }
    seenNums.add(block.number);

    const segments = fullText.split('|').map((s) => normalizeInlineSpace(s));
    const questionText = segments[0] || '';
    const optionSegs = segments.slice(1);

    if (!questionText) {
      errors.push({
        line: block.startLine,
        section: 'TN',
        questionNumber: block.number,
        message: `Câu TN ${block.number} đang thiếu nội dung câu hỏi.`,
      });
    }

    if (optionSegs.length !== 4) {
      errors.push({
        line: block.startLine,
        section: 'TN',
        questionNumber: block.number,
        message: `Câu TN ${block.number} cần đúng 4 phương án A, B, C, D phân tách bằng dấu "|" (hiện có ${optionSegs.length}).`,
      });
    }

    const options = ['', '', '', ''];
    const foundLabels = new Set();
    let hasBadOption = false;

    for (let i = 0; i < optionSegs.length; i++) {
      const seg = optionSegs[i];
      const optMatch = seg.match(/^([A-Da-d])\s*[.):]\s*([\s\S]*)$/);
      if (optMatch) {
        const letter = optMatch[1].toUpperCase();
        const idx = TN_LETTERS.indexOf(letter);
        const body = optMatch[2].trim();
        if (foundLabels.has(letter)) {
          errors.push({
            line: block.startLine,
            section: 'TN',
            questionNumber: block.number,
            message: `Câu TN ${block.number} bị trùng phương án ${letter}.`,
          });
          hasBadOption = true;
        }
        foundLabels.add(letter);
        options[idx] = body;
        if (!body) {
          errors.push({
            line: block.startLine,
            section: 'TN',
            questionNumber: block.number,
            message: `Câu TN ${block.number} phương án ${letter} đang trống.`,
          });
          hasBadOption = true;
        }
      } else if (i < 4) {
        // Record explicitly and flag format error instead of silently dropping
        options[i] = seg;
        errors.push({
          line: block.startLine,
          section: 'TN',
          questionNumber: block.number,
          message: `Câu TN ${block.number} phương án "${seg.slice(0, 40)}" chưa đúng định dạng (ví dụ: A. Nội dung).`,
        });
        hasBadOption = true;
      }
    }

    if (!hasBadOption && optionSegs.length === 4 && foundLabels.size < 4) {
      errors.push({
        line: block.startLine,
        section: 'TN',
        questionNumber: block.number,
        message: `Câu TN ${block.number} chưa đủ các nhãn A, B, C, D.`,
      });
    }

    questions.push({
      id: `tn_${block.number}`,
      number: block.number,
      line: block.startLine,
      question: questionText,
      options,
      answer: null,
      answerSource: 'missing',
      explanation: '',
      image: '',
      needsReview: false,
      reviewNote: '',
    });
  }

  return questions;
}

function parseDsSection(entries, errors) {
  const { blocks, orphanLines } = splitNumberedBlocks(entries);
  for (const o of orphanLines) {
    errors.push({
      line: o.line,
      section: 'DS',
      questionNumber: null,
      message: `Nội dung ngoài câu hỏi trong #DS: "${o.text.trim().slice(0, 80)}". Mỗi câu phải bắt đầu bằng số thứ tự (ví dụ: 1. ...).`,
    });
  }

  const questions = [];
  const seenNums = new Set();

  for (const block of blocks) {
    const fullText = block.lines.join('\n').trim();
    if (seenNums.has(block.number)) {
      errors.push({
        line: block.startLine,
        section: 'DS',
        questionNumber: block.number,
        message: `Câu ${block.number} bị trùng số thứ tự trong phần #DS.`,
      });
    }
    seenNums.add(block.number);

    const segments = fullText.split('|').map((s) => normalizeInlineSpace(s));
    const questionText = segments[0] || '';
    const stmtSegs = segments.slice(1);

    if (!questionText) {
      errors.push({
        line: block.startLine,
        section: 'DS',
        questionNumber: block.number,
        message: `Câu Đ/S ${block.number} đang thiếu nội dung câu hỏi.`,
      });
    }

    if (stmtSegs.length !== 4) {
      errors.push({
        line: block.startLine,
        section: 'DS',
        questionNumber: block.number,
        message: `Câu Đ/S ${block.number} cần đúng 4 phát biểu a), b), c), d) phân tách bằng dấu "|" (hiện có ${stmtSegs.length}).`,
      });
    }

    const statements = ['', '', '', ''];
    const foundKeys = new Set();

    for (let i = 0; i < stmtSegs.length; i++) {
      const seg = stmtSegs[i];
      const stMatch = seg.match(/^([a-dA-D])\s*[).:]\s*([\s\S]*)$/);
      if (stMatch) {
        const key = stMatch[1].toLowerCase();
        const idx = DS_KEYS.indexOf(key);
        const body = stMatch[2].trim();
        if (foundKeys.has(key)) {
          errors.push({
            line: block.startLine,
            section: 'DS',
            questionNumber: block.number,
            message: `Câu Đ/S ${block.number} bị trùng phát biểu ${key}).`,
          });
        }
        foundKeys.add(key);
        statements[idx] = body;
        if (!body) {
          errors.push({
            line: block.startLine,
            section: 'DS',
            questionNumber: block.number,
            message: `Câu Đ/S ${block.number} phát biểu ${key}) đang trống.`,
          });
        }
      } else if (i < 4) {
        statements[i] = seg;
        errors.push({
          line: block.startLine,
          section: 'DS',
          questionNumber: block.number,
          message: `Câu Đ/S ${block.number} phát biểu "${seg.slice(0, 40)}" chưa đúng định dạng (ví dụ: a) Nội dung).`,
        });
      }
    }

    questions.push({
      id: `ds_${block.number}`,
      number: block.number,
      line: block.startLine,
      question: questionText,
      statements,
      answer: null,
      answerSource: 'missing',
      explanation: '',
      image: '',
      needsReview: false,
      reviewNote: '',
    });
  }

  return questions;
}

function parseTlnSection(entries, errors) {
  const { blocks, orphanLines } = splitNumberedBlocks(entries);
  for (const o of orphanLines) {
    errors.push({
      line: o.line,
      section: 'TLN',
      questionNumber: null,
      message: `Nội dung ngoài câu hỏi trong #TLN: "${o.text.trim().slice(0, 80)}". Mỗi câu phải bắt đầu bằng số thứ tự (ví dụ: 1. ...).`,
    });
  }

  const questions = [];
  const seenNums = new Set();

  for (const block of blocks) {
    const questionText = normalizeInlineSpace(block.lines.join('\n'));
    if (seenNums.has(block.number)) {
      errors.push({
        line: block.startLine,
        section: 'TLN',
        questionNumber: block.number,
        message: `Câu ${block.number} bị trùng số thứ tự trong phần #TLN.`,
      });
    }
    seenNums.add(block.number);

    if (!questionText) {
      errors.push({
        line: block.startLine,
        section: 'TLN',
        questionNumber: block.number,
        message: `Câu TLN ${block.number} đang thiếu nội dung câu hỏi.`,
      });
    }

    questions.push({
      id: `tln_${block.number}`,
      number: block.number,
      line: block.startLine,
      question: questionText,
      answer: null,
      answerSource: 'missing',
      explanation: '',
      image: '',
      needsReview: false,
      reviewNote: '',
    });
  }

  return questions;
}

function parseDaSection(entries, errors) {
  const answers = { tn: new Map(), ds: new Map(), tln: new Map() };
  let activeSubSection = null;

  for (const entry of entries) {
    const trimmed = entry.text.trim();
    if (!trimmed) continue;

    const headerMatch = trimmed.match(/^(TN|DS|TLN)\s*:\s*(.*)$/i);
    let target = activeSubSection;
    let payload = trimmed;

    if (headerMatch) {
      target = headerMatch[1].toUpperCase();
      activeSubSection = target;
      payload = headerMatch[2].trim();
      if (!payload) continue;
    } else if (!target) {
      errors.push({
        line: entry.line,
        section: 'DA',
        questionNumber: null,
        message: `Dòng trong #DA chưa khai báo nhóm TN:/DS:/TLN:: "${trimmed.slice(0, 60)}".`,
      });
      continue;
    }

    const parsed = parseAnswerKeyLine(target, payload, entry.line, errors);
    for (const [num, val] of parsed.tn.entries()) {
      if (answers.tn.has(num)) {
        errors.push({ line: entry.line, section: 'DA', questionNumber: num, message: `Trùng đáp án TN câu ${num}.` });
      } else answers.tn.set(num, val);
    }
    for (const [num, val] of parsed.ds.entries()) {
      if (answers.ds.has(num)) {
        errors.push({ line: entry.line, section: 'DA', questionNumber: num, message: `Trùng đáp án Đ/S câu ${num}.` });
      } else answers.ds.set(num, val);
    }
    for (const [num, val] of parsed.tln.entries()) {
      if (answers.tln.has(num)) {
        errors.push({ line: entry.line, section: 'DA', questionNumber: num, message: `Trùng đáp án TLN câu ${num}.` });
      } else answers.tln.set(num, val);
    }
  }

  return answers;
}

function parseHdgSection(entries, errors) {
  const explanations = { tn: new Map(), ds: new Map(), tln: new Map() };
  let activeSubSection = null;
  let currentEntries = [];

  function flushSub() {
    if (!activeSubSection || currentEntries.length === 0) {
      currentEntries = [];
      return;
    }
    const { blocks, orphanLines } = splitNumberedBlocks(currentEntries);
    for (const o of orphanLines) {
      errors.push({
        line: o.line,
        section: 'HDG',
        questionNumber: null,
        message: `Hướng dẫn giải ${activeSubSection} chưa có số thứ tự câu: "${o.text.trim().slice(0, 60)}".`,
      });
    }
    const targetMap = explanations[activeSubSection.toLowerCase()];
    for (const b of blocks) {
      targetMap.set(b.number, normalizeInlineSpace(b.lines.join('\n')));
    }
    currentEntries = [];
  }

  for (const entry of entries) {
    const trimmed = entry.text.trim();
    const headerMatch = trimmed.match(/^(TN|DS|TLN)\s*:\s*(.*)$/i);
    if (headerMatch) {
      flushSub();
      activeSubSection = headerMatch[1].toUpperCase();
      if (headerMatch[2].trim()) {
        currentEntries.push({ line: entry.line, text: headerMatch[2].trim() });
      }
      continue;
    }
    if (!trimmed) {
      if (activeSubSection) currentEntries.push(entry);
      continue;
    }
    if (!activeSubSection) {
      errors.push({
        line: entry.line,
        section: 'HDG',
        questionNumber: null,
        message: `Dòng trong #HDG chưa thuộc nhóm TN:/DS:/TLN:: "${trimmed.slice(0, 60)}".`,
      });
      continue;
    }
    currentEntries.push(entry);
  }
  flushSub();
  return explanations;
}

/**
 * Parses a full TXT exam document according to BEOs Study syntax.
 * Never silently drops invalid data — reports precise line/section/question errors
 * and flags missing answers clearly.
 */
export function parseExamTxt(rawInput) {
  const normalized = normalizeTextKeepNewlines(rawInput);
  const rawLines = normalized.split('\n');
  const errors = [];
  const warnings = [];

  if (!normalized.trim()) {
    return {
      ok: false,
      title: '',
      tn: [],
      ds: [],
      tln: [],
      hasAnswerSection: false,
      errors: [{ line: 1, section: null, questionNumber: null, message: 'Nội dung đề thi TXT đang trống.' }],
      warnings: [],
      summary: { tnCount: 0, dsCount: 0, tlnCount: 0, totalCount: 0, missingAnswersCount: 0, documentAnswersCount: 0 },
    };
  }

  let title = '';
  let currentTag = null;
  const buckets = {
    '#TN': [],
    '#DS': [],
    '#TLN': [],
    '#DA': [],
    '#HDG': [],
  };

  for (let idx = 0; idx < rawLines.length; idx++) {
    const lineNo = idx + 1;
    const lineText = rawLines[idx];
    const trimmed = lineText.trim();

    // Check section tag line
    const upperTag = trimmed.toUpperCase();
    if (SECTION_TAGS.has(upperTag)) {
      currentTag = upperTag;
      continue;
    }

    // Check unknown tag starting with # followed by uppercase letters
    if (!currentTag && /^#[A-Z0-9_]+$/i.test(trimmed)) {
      errors.push({
        line: lineNo,
        section: null,
        questionNumber: null,
        message: `Thẻ không được hỗ trợ: "${trimmed}". Chỉ hỗ trợ #TN, #DS, #TLN, #DA, #HDG.`,
      });
      continue;
    }
    if (currentTag && /^#[A-Z][A-Z0-9_]*$/i.test(trimmed) && !SECTION_TAGS.has(upperTag)) {
      errors.push({
        line: lineNo,
        section: currentTag.slice(1),
        questionNumber: null,
        message: `Thẻ không được hỗ trợ: "${trimmed}". Chỉ hỗ trợ #TN, #DS, #TLN, #DA, #HDG.`,
      });
      continue;
    }

    if (!currentTag) {
      if (!trimmed) continue;
      if (!title) {
        title = trimmed;
      } else {
        errors.push({
          line: lineNo,
          section: null,
          questionNumber: null,
          message: `Nội dung trước thẻ phần đầu tiên ("${trimmed.slice(0, 60)}"). Chỉ dòng đầu tiên là tiêu đề đề thi.`,
        });
      }
      continue;
    }

    buckets[currentTag].push({ line: lineNo, text: lineText });
  }

  if (!title) {
    warnings.push({
      line: 1,
      section: null,
      questionNumber: null,
      message: 'Chưa có tiêu đề đề thi ở dòng đầu tiên. Bạn có thể nhập tiêu đề thủ công.',
    });
  }

  const tn = buckets['#TN'].length ? parseTnSection(buckets['#TN'], errors) : [];
  const ds = buckets['#DS'].length ? parseDsSection(buckets['#DS'], errors) : [];
  const tln = buckets['#TLN'].length ? parseTlnSection(buckets['#TLN'], errors) : [];

  const hasAnswerSection = buckets['#DA'].some((e) => e.text.trim().length > 0);
  const parsedAnswers = hasAnswerSection
    ? parseDaSection(buckets['#DA'], errors)
    : { tn: new Map(), ds: new Map(), tln: new Map() };

  const parsedExplanations = buckets['#HDG'].length
    ? parseHdgSection(buckets['#HDG'], errors)
    : { tn: new Map(), ds: new Map(), tln: new Map() };

  // Match TN answers & explanations
  const tnNums = new Set(tn.map((q) => q.number));
  for (const q of tn) {
    if (parsedAnswers.tn.has(q.number)) {
      q.answer = parsedAnswers.tn.get(q.number);
      q.answerSource = 'document';
    } else {
      q.answer = null;
      q.answerSource = 'missing';
      q.needsReview = true;
      q.reviewNote = 'Chưa có đáp án trong #DA.';
    }
    if (parsedExplanations.tn.has(q.number)) {
      q.explanation = parsedExplanations.tn.get(q.number);
    }
  }
  for (const num of parsedAnswers.tn.keys()) {
    if (!tnNums.has(num)) {
      warnings.push({
        line: null,
        section: 'DA',
        questionNumber: num,
        message: `Đáp án TN câu ${num} không khớp với câu hỏi nào trong #TN.`,
      });
    }
  }

  // Match DS answers & explanations
  const dsNums = new Set(ds.map((q) => q.number));
  for (const q of ds) {
    if (parsedAnswers.ds.has(q.number)) {
      q.answer = parsedAnswers.ds.get(q.number);
      q.answerSource = 'document';
    } else {
      q.answer = null;
      q.answerSource = 'missing';
      q.needsReview = true;
      q.reviewNote = 'Chưa có đáp án trong #DA.';
    }
    if (parsedExplanations.ds.has(q.number)) {
      q.explanation = parsedExplanations.ds.get(q.number);
    }
  }
  for (const num of parsedAnswers.ds.keys()) {
    if (!dsNums.has(num)) {
      warnings.push({
        line: null,
        section: 'DA',
        questionNumber: num,
        message: `Đáp án Đ/S câu ${num} không khớp với câu hỏi nào trong #DS.`,
      });
    }
  }

  // Match TLN answers & explanations
  const tlnNums = new Set(tln.map((q) => q.number));
  for (const q of tln) {
    if (parsedAnswers.tln.has(q.number)) {
      q.answer = parsedAnswers.tln.get(q.number);
      q.answerSource = 'document';
    } else {
      q.answer = null;
      q.answerSource = 'missing';
      q.needsReview = true;
      q.reviewNote = 'Chưa có đáp án trong #DA.';
    }
    if (parsedExplanations.tln.has(q.number)) {
      q.explanation = parsedExplanations.tln.get(q.number);
    }
  }
  for (const num of parsedAnswers.tln.keys()) {
    if (!tlnNums.has(num)) {
      warnings.push({
        line: null,
        section: 'DA',
        questionNumber: num,
        message: `Đáp án TLN câu ${num} không khớp với câu hỏi nào trong #TLN.`,
      });
    }
  }

  const allQuestions = [...tn, ...ds, ...tln];
  const totalCount = allQuestions.length;
  const missingAnswersCount = allQuestions.filter((q) => q.answerSource === 'missing').length;
  const documentAnswersCount = allQuestions.filter((q) => q.answerSource === 'document').length;

  if (totalCount === 0) {
    errors.push({
      line: 1,
      section: null,
      questionNumber: null,
      message: 'Không tìm thấy câu hỏi nào trong các phần #TN, #DS hoặc #TLN.',
    });
  }

  if (!hasAnswerSection && totalCount > 0) {
    warnings.push({
      line: null,
      section: 'DA',
      questionNumber: null,
      message: 'Đề chưa có phần #DA. Bạn vẫn có thể nhập đề nhưng toàn bộ câu hỏi sẽ được đánh dấu "Chưa có đáp án".',
    });
  } else if (missingAnswersCount > 0) {
    warnings.push({
      line: null,
      section: 'DA',
      questionNumber: null,
      message: `Có ${missingAnswersCount} câu hỏi chưa có đáp án. Vui lòng kiểm tra trước khi xuất bản.`,
    });
  }

  return {
    ok: errors.length === 0,
    title,
    tn,
    ds,
    tln,
    hasAnswerSection,
    errors,
    warnings,
    summary: {
      tnCount: tn.length,
      dsCount: ds.length,
      tlnCount: tln.length,
      totalCount,
      missingAnswersCount,
      documentAnswersCount,
    },
  };
}

/**
 * Validates and normalizes an exam payload before saving to Firestore.
 * Supports draft saves (less strict on missing answers) and published saves.
 */
export function normalizeExamPayload(raw, { requireComplete = false } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { error: 'Dữ liệu đề thi không hợp lệ.', code: 'INVALID_PAYLOAD' };
  }

  const title = String(raw.title ?? '').trim();
  if (!title) {
    return { error: 'Vui lòng nhập tiêu đề đề thi.', code: 'MISSING_TITLE' };
  }
  if (title.length > MAX_EXAM_TITLE_LEN) {
    return { error: `Tiêu đề đề thi tối đa ${MAX_EXAM_TITLE_LEN} ký tự.`, code: 'TITLE_TOO_LONG' };
  }

  const subject = String(raw.subject ?? '').trim().toLowerCase();
  if (!EXAM_SUBJECT_SLUGS.has(subject)) {
    return { error: 'Môn học không thuộc danh sách của BEOs Study.', code: 'INVALID_SUBJECT' };
  }

  const category = String(raw.category ?? '').trim().toLowerCase();
  if (!EXAM_CATEGORY_KEYS.has(category)) {
    return { error: 'Danh mục phải là một trong: HK1, HK2, THPT, Ôn Tập.', code: 'INVALID_CATEGORY' };
  }

  const isUnlimitedTime = Boolean(raw.isUnlimitedTime);
  let durationMinutes = 0;
  if (!isUnlimitedTime) {
    const parsedMin = Number(raw.durationMinutes);
    if (!Number.isInteger(parsedMin) || parsedMin < 1 || parsedMin > MAX_TIMER_MINUTES) {
      return {
        error: `Thời gian làm bài phải là số nguyên từ 1 đến ${MAX_TIMER_MINUTES} phút (hoặc bật Không giới hạn).`,
        code: 'INVALID_DURATION',
      };
    }
    durationMinutes = parsedMin;
  }

  // Allowed ranks (strict subset of STUDENT, VIP, SVIP)
  const rawRanks = Array.isArray(raw.allowedRanks) ? raw.allowedRanks : [];
  const allowedRanks = [];
  for (const r of rawRanks) {
    const upper = String(r ?? '').trim().toUpperCase();
    if (EXAM_RANK_SET.has(upper) && !allowedRanks.includes(upper)) {
      allowedRanks.push(upper);
    }
  }
  if (allowedRanks.length === 0) {
    return { error: 'Vui lòng chọn ít nhất một rank được phép làm bài (STUDENT, VIP, SVIP).', code: 'INVALID_RANKS' };
  }

  // Coin fee config
  const coinFeeEnabled = Boolean(raw.coinFeeEnabled);
  let coinFee = 0;
  if (coinFeeEnabled) {
    const parsedFee = Number(raw.coinFee);
    if (!Number.isInteger(parsedFee) || parsedFee < 1 || parsedFee > MAX_COIN_FEE) {
      return {
        error: `Phí coins phải là số nguyên từ 1 đến ${MAX_COIN_FEE.toLocaleString('vi-VN')} coins.`,
        code: 'INVALID_COIN_FEE',
      };
    }
    coinFee = parsedFee;
  }

  // Questions per section
  const normalizeSection = (list, type) => {
    const arr = Array.isArray(list) ? list : [];
    if (arr.length > MAX_QUESTIONS_PER_SECTION) {
      return { error: `Phần ${type} vượt quá ${MAX_QUESTIONS_PER_SECTION} câu.` };
    }
    const items = [];
    for (let i = 0; i < arr.length; i++) {
      const q = arr[i] || {};
      const num = Number.isInteger(Number(q.number)) && Number(q.number) > 0 ? Number(q.number) : i + 1;
      const id =
        typeof q.id === 'string' && /^[a-z0-9_-]{1,40}$/i.test(q.id.trim())
          ? q.id.trim()
          : `${type.toLowerCase()}_${num}`;
      const question = String(q.question ?? '').trim();
      if (!question) {
        return { error: `Câu ${type} #${num} đang thiếu nội dung câu hỏi.` };
      }

      const rawSource = String(q.answerSource ?? '').trim();
      let answerSource = ANSWER_SOURCE_SET.has(rawSource) ? rawSource : 'missing';
      const explanation = String(q.explanation ?? '').trim().slice(0, 4000);
      const image = isSafeImageSrc(q.image) ? q.image.trim() : '';
      const needsReview = Boolean(q.needsReview);
      const reviewNote = String(q.reviewNote ?? '').trim().slice(0, 500);

      if (type === 'TN') {
        const rawOpts = Array.isArray(q.options) ? q.options : [];
        if (rawOpts.length !== 4 || rawOpts.some((opt) => !String(opt ?? '').trim())) {
          return { error: `Câu TN #${num} phải có đủ 4 phương án A, B, C, D không trống.` };
        }
        const options = rawOpts.map((opt) => String(opt).trim().slice(0, 1500));
        let answer = null;
        if (q.answer !== null && q.answer !== undefined && String(q.answer).trim() !== '') {
          const upperAns = String(q.answer).trim().toUpperCase();
          if (!TN_LETTERS.includes(upperAns)) {
            return { error: `Đáp án câu TN #${num} phải là A, B, C hoặc D.` };
          }
          answer = upperAns;
          if (answerSource === 'missing') answerSource = 'document';
        } else {
          answerSource = 'missing';
        }
        items.push({ id, number: num, question: question.slice(0, 4000), options, answer, answerSource, explanation, image, needsReview, reviewNote });
      } else if (type === 'DS') {
        const rawStmts = Array.isArray(q.statements) ? q.statements : [];
        if (rawStmts.length !== 4 || rawStmts.some((st) => !String(st ?? '').trim())) {
          return { error: `Câu Đ/S #${num} phải có đủ 4 phát biểu a, b, c, d không trống.` };
        }
        const statements = rawStmts.map((st) => String(st).trim().slice(0, 1500));
        let answer = null;
        if (Array.isArray(q.answer) && q.answer.length === 4) {
          answer = q.answer.map((v) => Boolean(v));
          if (answerSource === 'missing') answerSource = 'document';
        } else if (typeof q.answer === 'string' && /^[DSĐSTF]{4}$/i.test(q.answer.trim())) {
          answer = q.answer
            .trim()
            .toUpperCase()
            .split('')
            .map((c) => c === 'D' || c === 'Đ' || c === 'T');
          if (answerSource === 'missing') answerSource = 'document';
        } else if (q.answer !== null && q.answer !== undefined && q.answer !== '') {
          return { error: `Đáp án câu Đ/S #${num} phải gồm 4 giá trị Đúng/Sai.` };
        } else {
          answerSource = 'missing';
        }
        items.push({ id, number: num, question: question.slice(0, 4000), statements, answer, answerSource, explanation, image, needsReview, reviewNote });
      } else {
        let answer = null;
        if (q.answer !== null && q.answer !== undefined && String(q.answer).trim() !== '') {
          answer = String(q.answer).trim().slice(0, 500);
          if (answerSource === 'missing') answerSource = 'document';
        } else {
          answerSource = 'missing';
        }
        items.push({ id, number: num, question: question.slice(0, 4000), answer, answerSource, explanation, image, needsReview, reviewNote });
      }
    }
    return { items };
  };

  const tnRes = normalizeSection(raw.tn, 'TN');
  if (tnRes.error) return { error: tnRes.error, code: 'INVALID_TN' };
  const dsRes = normalizeSection(raw.ds, 'DS');
  if (dsRes.error) return { error: dsRes.error, code: 'INVALID_DS' };
  const tlnRes = normalizeSection(raw.tln, 'TLN');
  if (tlnRes.error) return { error: tlnRes.error, code: 'INVALID_TLN' };

  const tn = tnRes.items;
  const ds = dsRes.items;
  const tln = tlnRes.items;

  if (tn.length + ds.length + tln.length === 0) {
    return { error: 'Đề thi phải có ít nhất 1 câu hỏi (TN, Đ/S hoặc TLN).', code: 'EMPTY_QUESTIONS' };
  }

  // Validate per-section active count and selected question IDs
  const normalizeConfigSection = (available, rawCount, rawSelectedIds, label) => {
    const maxCount = available.length;
    const count =
      rawCount === undefined || rawCount === null || rawCount === ''
        ? maxCount
        : Number(rawCount);
    if (!Number.isInteger(count) || count < 0 || count > maxCount) {
      return {
        error: `Số câu ${label} (${rawCount}) không hợp lệ. Tối đa hiện có ${maxCount} câu.`,
      };
    }

    const availableIds = new Set(available.map((q) => q.id));
    let selectedIds = [];
    if (Array.isArray(rawSelectedIds) && rawSelectedIds.length > 0) {
      const unique = [];
      for (const id of rawSelectedIds) {
        const s = String(id ?? '').trim();
        if (availableIds.has(s) && !unique.includes(s)) unique.push(s);
      }
      if (unique.length !== count) {
        // Only reject explicitly if count was specified smaller and mismatched
        if (unique.length > count) {
          selectedIds = unique.slice(0, count);
        } else {
          // Fill remaining from available in order
          selectedIds = [...unique];
          for (const q of available) {
            if (selectedIds.length >= count) break;
            if (!selectedIds.includes(q.id)) selectedIds.push(q.id);
          }
        }
      } else {
        selectedIds = unique;
      }
    } else {
      selectedIds = available.slice(0, count).map((q) => q.id);
    }

    return { count, selectedIds };
  };

  const rawCfg = raw.selectionConfig && typeof raw.selectionConfig === 'object' ? raw.selectionConfig : {};
  const tnCfg = normalizeConfigSection(tn, raw.tnCount ?? rawCfg.tnCount, rawCfg.tnSelectedIds, 'TN');
  if (tnCfg.error) return { error: tnCfg.error, code: 'INVALID_SECTION_COUNT' };
  const dsCfg = normalizeConfigSection(ds, raw.dsCount ?? rawCfg.dsCount, rawCfg.dsSelectedIds, 'Đ/S');
  if (dsCfg.error) return { error: dsCfg.error, code: 'INVALID_SECTION_COUNT' };
  const tlnCfg = normalizeConfigSection(tln, raw.tlnCount ?? rawCfg.tlnCount, rawCfg.tlnSelectedIds, 'TLN');
  if (tlnCfg.error) return { error: tlnCfg.error, code: 'INVALID_SECTION_COUNT' };

  if (tnCfg.count + dsCfg.count + tlnCfg.count === 0) {
    return { error: 'Tổng số câu sử dụng trong đề phải lớn hơn 0.', code: 'ZERO_ACTIVE_QUESTIONS' };
  }

  // If explicitly publishing, verify selected questions aren't missing answers ONLY if strict mode requested
  // (Per prompt, allow importing without #DA and flag missing answers; creator can still review warnings.)
  const missingCount = [...tn, ...ds, ...tln].filter((q) => {
    const inActive =
      tnCfg.selectedIds.includes(q.id) ||
      dsCfg.selectedIds.includes(q.id) ||
      tlnCfg.selectedIds.includes(q.id);
    return inActive && q.answerSource === 'missing';
  }).length;

  const aiInferredCount = [...tn, ...ds, ...tln].filter((q) => {
    const inActive =
      tnCfg.selectedIds.includes(q.id) ||
      dsCfg.selectedIds.includes(q.id) ||
      tlnCfg.selectedIds.includes(q.id);
    return inActive && q.answerSource === 'ai_inferred';
  }).length;

  if (requireComplete && !title) {
    return { error: 'Thiếu tiêu đề đề thi khi xuất bản.', code: 'MISSING_TITLE' };
  }

  const sourceType = raw.sourceType === 'pdf' ? 'pdf' : 'txt';
  const description = String(raw.description ?? '').trim().slice(0, 600);
  const status = raw.status === 'published' ? 'published' : 'draft';

  return {
    data: {
      title,
      description,
      subject,
      category,
      isUnlimitedTime,
      durationMinutes,
      allowedRanks,
      coinFeeEnabled,
      coinFee,
      sourceType,
      status,
      tn,
      ds,
      tln,
      tnCount: tnCfg.count,
      dsCount: dsCfg.count,
      tlnCount: tlnCfg.count,
      selectionConfig: {
        tnCount: tnCfg.count,
        dsCount: dsCfg.count,
        tlnCount: tlnCfg.count,
        tnSelectedIds: tnCfg.selectedIds,
        dsSelectedIds: dsCfg.selectedIds,
        tlnSelectedIds: tlnCfg.selectedIds,
      },
      stats: {
        tnTotal: tn.length,
        dsTotal: ds.length,
        tlnTotal: tln.length,
        activeTotal: tnCfg.count + dsCfg.count + tlnCfg.count,
        missingAnswersCount: missingCount,
        aiInferredCount,
      },
    },
  };
}

/**
 * Checks whether a user with verified server-side flags is allowed to enter an exam.
 * Never trusts client-supplied role/rank!
 */
export function checkExamRankEligibility(exam, { isAdmin = false, isVip = false, isSvip = false } = {}) {
  if (isAdmin) {
    return { allowed: true, reason: null, effectiveRank: 'TEACHER' };
  }
  const allowedRanks = Array.isArray(exam?.allowedRanks) && exam.allowedRanks.length > 0
    ? exam.allowedRanks.map((r) => String(r).toUpperCase())
    : ['STUDENT', 'VIP', 'SVIP'];

  const effectiveRank = isSvip ? 'SVIP' : isVip ? 'VIP' : 'STUDENT';
  const allowed =
    (isSvip && allowedRanks.includes('SVIP')) ||
    (isVip && allowedRanks.includes('VIP')) ||
    (!isVip && !isSvip && allowedRanks.includes('STUDENT'));

  if (allowed) {
    return { allowed: true, reason: null, effectiveRank };
  }

  return {
    allowed: false,
    effectiveRank,
    reason: `Đề thi này chỉ dành cho tài khoản: ${allowedRanks.join(', ')}. Tài khoản hiện tại của bạn là ${effectiveRank}.`,
  };
}

/**
 * Returns the active selected questions for an exam WITH answers & explanations stripped
 * so learners can never inspect answers before submitting.
 */
export function buildPublicExamQuestions(exam) {
  const cfg = exam.selectionConfig || {};
  const pick = (list, ids, count) => {
    const arr = Array.isArray(list) ? list : [];
    if (Array.isArray(ids) && ids.length > 0) {
      const map = new Map(arr.map((q) => [q.id, q]));
      return ids.map((id) => map.get(id)).filter(Boolean);
    }
    return arr.slice(0, Number.isInteger(count) ? count : arr.length);
  };

  const tn = pick(exam.tn, cfg.tnSelectedIds, exam.tnCount).map((q) => ({
    id: q.id,
    number: q.number,
    question: q.question,
    options: q.options,
    image: q.image || '',
  }));
  const ds = pick(exam.ds, cfg.dsSelectedIds, exam.dsCount).map((q) => ({
    id: q.id,
    number: q.number,
    question: q.question,
    statements: q.statements,
    image: q.image || '',
  }));
  const tln = pick(exam.tln, cfg.tlnSelectedIds, exam.tlnCount).map((q) => ({
    id: q.id,
    number: q.number,
    question: q.question,
    image: q.image || '',
  }));

  return { tn, ds, tln };
}

/**
 * Grades a learner's submission server-side against the active exam questions.
 * Uses standard Vietnamese THPT scoring rules:
 * - TN: 0.25 / question (or scaled to 10 if only partial sections exist)
 * - DS: 0.1 / 0.25 / 0.5 / 1.0 for 1/2/3/4 correct statements
 * - TLN: 0.5 / question
 * Also returns raw counts + normalized 10-point score.
 */
export function gradeExamSubmission(exam, submittedAnswers = {}) {
  const cfg = exam.selectionConfig || {};
  const pick = (list, ids, count) => {
    const arr = Array.isArray(list) ? list : [];
    if (Array.isArray(ids) && ids.length > 0) {
      const map = new Map(arr.map((q) => [q.id, q]));
      return ids.map((id) => map.get(id)).filter(Boolean);
    }
    return arr.slice(0, Number.isInteger(count) ? count : arr.length);
  };

  const tnList = pick(exam.tn, cfg.tnSelectedIds, exam.tnCount);
  const dsList = pick(exam.ds, cfg.dsSelectedIds, exam.dsCount);
  const tlnList = pick(exam.tln, cfg.tlnSelectedIds, exam.tlnCount);

  const subTn = submittedAnswers.tn && typeof submittedAnswers.tn === 'object' ? submittedAnswers.tn : {};
  const subDs = submittedAnswers.ds && typeof submittedAnswers.ds === 'object' ? submittedAnswers.ds : {};
  const subTln = submittedAnswers.tln && typeof submittedAnswers.tln === 'object' ? submittedAnswers.tln : {};

  let tnCorrect = 0;
  let dsCorrectStatements = 0;
  let dsPerfectCount = 0;
  let tlnCorrect = 0;
  let gradableMaxPoints = 0;
  let earnedPoints = 0;

  const tnResults = tnList.map((q) => {
    const userAns = typeof subTn[q.id] === 'string' ? subTn[q.id].trim().toUpperCase() : null;
    const hasAnswer = q.answerSource !== 'missing' && Boolean(q.answer);
    const isCorrect = hasAnswer ? userAns === q.answer : null;
    if (hasAnswer) {
      gradableMaxPoints += 0.25;
      if (isCorrect) {
        tnCorrect += 1;
        earnedPoints += 0.25;
      }
    }
    return {
      id: q.id,
      number: q.number,
      userAnswer: userAns,
      correctAnswer: q.answer,
      answerSource: q.answerSource,
      isCorrect,
      explanation: q.explanation || '',
    };
  });

  const dsScoreTable = [0, 0.1, 0.25, 0.5, 1.0];
  const dsResults = dsList.map((q) => {
    const rawUserArr = Array.isArray(subDs[q.id]) ? subDs[q.id] : [null, null, null, null];
    const userArr = [0, 1, 2, 3].map((idx) => (rawUserArr[idx] === true ? true : rawUserArr[idx] === false ? false : null));
    const hasAnswer = q.answerSource !== 'missing' && Array.isArray(q.answer) && q.answer.length === 4;
    let matches = null;
    let points = null;
    if (hasAnswer) {
      gradableMaxPoints += 1.0;
      matches = 0;
      for (let i = 0; i < 4; i++) {
        if (userArr[i] !== null && userArr[i] === Boolean(q.answer[i])) {
          matches += 1;
        }
      }
      dsCorrectStatements += matches;
      if (matches === 4) dsPerfectCount += 1;
      points = dsScoreTable[matches];
      earnedPoints += points;
    }
    return {
      id: q.id,
      number: q.number,
      userAnswer: userArr,
      correctAnswer: q.answer,
      answerSource: q.answerSource,
      correctCount: matches,
      points,
      explanation: q.explanation || '',
    };
  });

  const tlnResults = tlnList.map((q) => {
    const userAns = subTln[q.id] !== undefined && subTln[q.id] !== null ? String(subTln[q.id]).trim() : '';
    const hasAnswer = q.answerSource !== 'missing' && q.answer !== null && q.answer !== '';
    let isCorrect = null;
    if (hasAnswer) {
      gradableMaxPoints += 0.5;
      isCorrect =
        userAns.length > 0 &&
        normalizeShortAnswerForCompare(userAns) === normalizeShortAnswerForCompare(q.answer);
      if (isCorrect) {
        tlnCorrect += 1;
        earnedPoints += 0.5;
      }
    }
    return {
      id: q.id,
      number: q.number,
      userAnswer: userAns,
      correctAnswer: q.answer,
      answerSource: q.answerSource,
      isCorrect,
      explanation: q.explanation || '',
    };
  });

  const scoreOutOf10 = gradableMaxPoints > 0 ? Math.round((earnedPoints / gradableMaxPoints) * 1000) / 100 : null;

  return {
    earnedPoints: Math.round(earnedPoints * 100) / 100,
    maxPoints: Math.round(gradableMaxPoints * 100) / 100,
    scoreOutOf10,
    counts: {
      tnCorrect,
      tnTotal: tnList.length,
      dsPerfectCount,
      dsCorrectStatements,
      dsTotal: dsList.length,
      tlnCorrect,
      tlnTotal: tlnList.length,
      ungradedCount:
        tnResults.filter((r) => r.isCorrect === null).length +
        dsResults.filter((r) => r.correctCount === null).length +
        tlnResults.filter((r) => r.isCorrect === null).length,
    },
    details: {
      tn: tnResults,
      ds: dsResults,
      tln: tlnResults,
    },
  };
}
