/**
 * BEOs Study — Server-side PDF Exam Parser using Gemini Interactions API (@google/genai)
 *
 * Security & Integrity Rules:
 * - Reads GEMINI_API_KEY strictly from server env (never exposed to browser).
 * - Uses modern Interactions API (ai.interactions.create) with store: false.
 * - Uses gemini-helium (multimodal PDF document input + structured JSON output).
 * - Strictly distinguishes answer origin: 'document' | 'ai_inferred' | 'missing'.
 * - Never fabricates or mocks fallback questions when API key is missing or calls fail.
 */

import { GoogleGenAI } from '@google/genai';

export const PDF_MAX_BYTES = 10 * 1024 * 1024; // 10 MiB raw PDF limit
export const PDF_GEMINI_MODEL = 'gemini-helium';

const PDF_EXAM_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Tiêu đề đề thi nhận diện từ PDF (chuỗi rỗng nếu không thấy).' },
    documentNotes: {
      type: 'array',
      items: { type: 'string' },
      description: 'Các lưu ý về chất lượng PDF, bảng biểu, hình vẽ cần người tạo đề kiểm tra thủ công.',
    },
    hasEmbeddedAnswerTable: { type: 'boolean' },
    tn: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          number: { type: 'integer' },
          question: { type: 'string' },
          options: {
            type: 'array',
            items: { type: 'string' },
            minItems: 4,
            maxItems: 4,
          },
          answer: { type: 'string', description: 'A, B, C, D hoặc chuỗi rỗng nếu không rõ.' },
          answerSource: {
            type: 'string',
            enum: ['document', 'ai_inferred', 'missing'],
            description: 'document = có đáp án gốc trong PDF (đánh dấu/bảng đáp án/ngay dưới câu); ai_inferred = AI tự giải suy luận; missing = không tìm thấy.',
          },
          explanation: { type: 'string' },
          pageNumber: { type: 'integer' },
          hasVisualElement: { type: 'boolean' },
          needsReview: { type: 'boolean' },
          reviewNote: { type: 'string' },
        },
        required: ['number', 'question', 'options', 'answer', 'answerSource', 'needsReview'],
      },
    },
    ds: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          number: { type: 'integer' },
          question: { type: 'string' },
          statements: {
            type: 'array',
            items: { type: 'string' },
            minItems: 4,
            maxItems: 4,
          },
          answer: {
            type: 'string',
            description: 'Chuỗi 4 ký tự D hoặc S (ví dụ DSDS), hoặc chuỗi rỗng nếu không tìm thấy.',
          },
          answerSource: {
            type: 'string',
            enum: ['document', 'ai_inferred', 'missing'],
          },
          explanation: { type: 'string' },
          pageNumber: { type: 'integer' },
          hasVisualElement: { type: 'boolean' },
          needsReview: { type: 'boolean' },
          reviewNote: { type: 'string' },
        },
        required: ['number', 'question', 'statements', 'answer', 'answerSource', 'needsReview'],
      },
    },
    tln: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          number: { type: 'integer' },
          question: { type: 'string' },
          answer: { type: 'string' },
          answerSource: {
            type: 'string',
            enum: ['document', 'ai_inferred', 'missing'],
          },
          explanation: { type: 'string' },
          pageNumber: { type: 'integer' },
          hasVisualElement: { type: 'boolean' },
          needsReview: { type: 'boolean' },
          reviewNote: { type: 'string' },
        },
        required: ['number', 'question', 'answer', 'answerSource', 'needsReview'],
      },
    },
  },
  required: ['title', 'tn', 'ds', 'tln', 'hasEmbeddedAnswerTable', 'documentNotes'],
};

const PDF_SYSTEM_INSTRUCTION = `Bạn là bộ trích xuất đề thi chính xác cao cho hệ thống BEOs Study (Việt Nam).
Nhiệm vụ của bạn:
1. Đọc toàn bộ các trang của tài liệu PDF (kể cả PDF scan, bố cục nhiều cột, bảng số liệu, công thức toán học/hóa học).
2. Phân loại chính xác câu hỏi vào 3 phần:
   - tn: Trắc nghiệm nhiều lựa chọn (4 phương án A, B, C, D). KHÔNG giữ tiền tố "A.", "B.", "C.", "D." lặp lại nếu đã tách vào mảng options (chỉ giữ nội dung phương án).
   - ds: Trắc nghiệm Đúng/Sai (4 phát biểu a, b, c, d). Chỉ giữ nội dung phát biểu trong mảng statements.
   - tln: Câu hỏi trả lời ngắn.
3. Giữ nguyên đầy đủ nội dung tiếng Việt có dấu, ký hiệu toán học (Unicode hoặc LaTeX rõ ràng như x², √x, ∫, ∑, ≤, ≥, π) và công thức hóa học (H₂SO₄, Fe²⁺, →).
4. Bảng biểu: chuyển đổi cẩn thận thành văn bản có cấu trúc dễ đọc trong nội dung câu hỏi để không mất số liệu.
5. Nếu câu hỏi có hình vẽ, đồ thị hoặc biểu đồ mà không thể diễn đạt hết bằng chữ: đặt hasVisualElement = true, needsReview = true và ghi rõ trong reviewNote (ví dụ: "Trang 2 có đồ thị/hình vẽ, vui lòng cắt ảnh đính kèm thủ công").
6. XỬ LÝ ĐÁP ÁN — QUY TẮC NGHIÊM NGẶT:
   - Tìm đáp án từ: (a) bảng đáp án ở cuối đề, (b) phần đáp án riêng, (c) ghi chú ngay dưới câu hỏi, (d) phương án được tô đậm/gạch chân/đổi màu/khoanh tròn trong PDF.
   - Đối chiếu CHÍNH XÁC theo số thứ tự câu hỏi và đúng loại câu (TN/ĐS/TLN), tuyệt đối không ghép nhầm đáp án giữa các câu.
   - Nếu đáp án có thật trong tài liệu PDF -> answerSource = "document".
   - Nếu tài liệu KHÔNG cung cấp đáp án cho câu đó:
     * CHỈ nếu cho phép suy luận, đặt answerSource = "ai_inferred" và needsReview = true, ghi rõ reviewNote = "Đáp án do AI suy luận, cần kiểm tra lại."
     * Nếu không được suy luận hoặc không chắc chắn -> để answer = "", answerSource = "missing", needsReview = true.
   - TUYỆT ĐỐI KHÔNG bao giờ gán answerSource = "document" cho đáp án không xuất hiện trong PDF.
7. Không tự bịa thêm câu hỏi không có trong tài liệu. Không bỏ sót câu hỏi ở các trang sau.`;

export class PdfParseError extends Error {
  constructor(message, code = 'PDF_PARSE_ERROR', status = 500) {
    super(message);
    this.name = 'PdfParseError';
    this.code = code;
    this.status = status;
  }
}

/**
 * Validates raw base64 PDF string (stripping optional data URI prefix).
 */
export function normalizePdfBase64(rawBase64) {
  if (typeof rawBase64 !== 'string' || !rawBase64.trim()) {
    throw new PdfParseError('Chưa có dữ liệu file PDF để phân tích.', 'MISSING_PDF', 400);
  }
  let cleaned = rawBase64.trim();
  if (cleaned.startsWith('data:')) {
    const commaIdx = cleaned.indexOf(',');
    if (commaIdx === -1) {
      throw new PdfParseError('Chuỗi data URI PDF không hợp lệ.', 'INVALID_PDF', 400);
    }
    const header = cleaned.slice(0, commaIdx).toLowerCase();
    if (!header.includes('application/pdf')) {
      throw new PdfParseError('Chỉ chấp nhận tệp định dạng PDF.', 'INVALID_FILE_TYPE', 400);
    }
    cleaned = cleaned.slice(commaIdx + 1).trim();
  }
  cleaned = cleaned.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(cleaned)) {
    throw new PdfParseError('Dữ liệu PDF base64 không hợp lệ.', 'INVALID_PDF', 400);
  }
  const approxBytes = Math.floor((cleaned.length * 3) / 4);
  if (approxBytes > PDF_MAX_BYTES) {
    throw new PdfParseError('Dung lượng PDF vượt quá giới hạn 10 MB.', 'PDF_TOO_LARGE', 413);
  }

  // Verify %PDF magic bytes from first 8 base64 characters
  try {
    const prefix = atob(cleaned.slice(0, 8));
    if (!prefix.startsWith('%PDF')) {
      throw new PdfParseError('Tệp tải lên không phải định dạng PDF hợp lệ.', 'INVALID_PDF_MAGIC', 400);
    }
  } catch (err) {
    if (err instanceof PdfParseError) throw err;
    throw new PdfParseError('Không thể giải mã tệp PDF.', 'INVALID_PDF', 400);
  }

  return { base64: cleaned, approxBytes };
}

/**
 * Strips duplicate option labels like "A. " or "a) " if the model included them.
 */
function stripOptionPrefix(text) {
  return String(text ?? '')
    .trim()
    .replace(/^[A-Da-d]\s*[.):]\s*/, '')
    .trim();
}

/**
 * Normalizes raw JSON returned by Gemini into the BEOs Study exam structure,
 * enforcing strict answerSource semantics ('document' | 'ai_inferred' | 'missing').
 */
export function normalizeGeminiPdfResult(parsed, { allowAiInference = false } = {}) {
  const safeObj = parsed && typeof parsed === 'object' ? parsed : {};
  const warnings = [];
  const notes = Array.isArray(safeObj.documentNotes) ? safeObj.documentNotes : [];
  for (const n of notes) {
    const s = String(n ?? '').trim();
    if (s) warnings.push({ section: null, questionNumber: null, message: s });
  }

  const resolveSource = (rawSrc, hasVal) => {
    if (!hasVal) return 'missing';
    if (rawSrc === 'document') return 'document';
    if (rawSrc === 'ai_inferred') return allowAiInference ? 'ai_inferred' : 'missing';
    return 'missing';
  };

  const tn = (Array.isArray(safeObj.tn) ? safeObj.tn : []).map((item, idx) => {
    const num = Number.isInteger(Number(item?.number)) && Number(item.number) > 0 ? Number(item.number) : idx + 1;
    const rawOpts = Array.isArray(item?.options) ? item.options : [];
    const options = [0, 1, 2, 3].map((i) => stripOptionPrefix(rawOpts[i] ?? ''));
    const rawAns = String(item?.answer ?? '').trim().toUpperCase();
    const validAns = /^[ABCD]$/.test(rawAns) ? rawAns : null;
    const answerSource = resolveSource(item?.answerSource, Boolean(validAns));
    const answer = answerSource === 'missing' ? null : validAns;
    const hasVisual = Boolean(item?.hasVisualElement);
    const missingOpts = options.some((o) => !o);
    const needsReview = Boolean(item?.needsReview) || hasVisual || missingOpts || answerSource !== 'document';
    const noteParts = [];
    if (item?.reviewNote) noteParts.push(String(item.reviewNote).trim());
    if (hasVisual && !noteParts.some((p) => /hình|đồ thị|biểu đồ/i.test(p))) {
      noteParts.push(`Trang ${item?.pageNumber || '?'} có hình ảnh/biểu đồ — vui lòng đính kèm ảnh thủ công.`);
    }
    if (missingOpts) noteParts.push('Thiếu một hoặc nhiều phương án A-D.');
    if (answerSource === 'ai_inferred') noteParts.push('Đáp án do AI suy luận — cần kiểm tra lại.');
    if (answerSource === 'missing') noteParts.push('Không tìm thấy đáp án trong PDF.');

    return {
      id: `tn_${num}`,
      number: num,
      question: String(item?.question ?? '').trim(),
      options,
      answer,
      answerSource,
      explanation: String(item?.explanation ?? '').trim(),
      image: '',
      pageNumber: Number.isInteger(Number(item?.pageNumber)) ? Number(item.pageNumber) : null,
      hasVisualElement: hasVisual,
      needsReview,
      reviewNote: noteParts.join(' '),
    };
  });

  const ds = (Array.isArray(safeObj.ds) ? safeObj.ds : []).map((item, idx) => {
    const num = Number.isInteger(Number(item?.number)) && Number(item.number) > 0 ? Number(item.number) : idx + 1;
    const rawStmts = Array.isArray(item?.statements) ? item.statements : [];
    const statements = [0, 1, 2, 3].map((i) => stripOptionPrefix(rawStmts[i] ?? ''));
    const rawAns = String(item?.answer ?? '').trim().toUpperCase();
    const validMatch = rawAns.match(/^[DSĐSTF]{4}$/);
    const validAns = validMatch
      ? rawAns.split('').map((c) => c === 'D' || c === 'Đ' || c === 'T')
      : null;
    const answerSource = resolveSource(item?.answerSource, Boolean(validAns));
    const answer = answerSource === 'missing' ? null : validAns;
    const hasVisual = Boolean(item?.hasVisualElement);
    const missingStmts = statements.some((o) => !o);
    const needsReview = Boolean(item?.needsReview) || hasVisual || missingStmts || answerSource !== 'document';
    const noteParts = [];
    if (item?.reviewNote) noteParts.push(String(item.reviewNote).trim());
    if (hasVisual && !noteParts.some((p) => /hình|đồ thị|biểu đồ/i.test(p))) {
      noteParts.push(`Trang ${item?.pageNumber || '?'} có hình ảnh/biểu đồ — vui lòng đính kèm ảnh thủ công.`);
    }
    if (missingStmts) noteParts.push('Thiếu một hoặc nhiều phát biểu a-d.');
    if (answerSource === 'ai_inferred') noteParts.push('Đáp án do AI suy luận — cần kiểm tra lại.');
    if (answerSource === 'missing') noteParts.push('Không tìm thấy đáp án Đ/S trong PDF.');

    return {
      id: `ds_${num}`,
      number: num,
      question: String(item?.question ?? '').trim(),
      statements,
      answer,
      answerSource,
      explanation: String(item?.explanation ?? '').trim(),
      image: '',
      pageNumber: Number.isInteger(Number(item?.pageNumber)) ? Number(item.pageNumber) : null,
      hasVisualElement: hasVisual,
      needsReview,
      reviewNote: noteParts.join(' '),
    };
  });

  const tln = (Array.isArray(safeObj.tln) ? safeObj.tln : []).map((item, idx) => {
    const num = Number.isInteger(Number(item?.number)) && Number(item.number) > 0 ? Number(item.number) : idx + 1;
    const rawAns = String(item?.answer ?? '').trim();
    const answerSource = resolveSource(item?.answerSource, Boolean(rawAns));
    const answer = answerSource === 'missing' ? null : rawAns;
    const hasVisual = Boolean(item?.hasVisualElement);
    const needsReview = Boolean(item?.needsReview) || hasVisual || answerSource !== 'document';
    const noteParts = [];
    if (item?.reviewNote) noteParts.push(String(item.reviewNote).trim());
    if (hasVisual && !noteParts.some((p) => /hình|đồ thị|biểu đồ/i.test(p))) {
      noteParts.push(`Trang ${item?.pageNumber || '?'} có hình ảnh/biểu đồ — vui lòng đính kèm ảnh thủ công.`);
    }
    if (answerSource === 'ai_inferred') noteParts.push('Đáp án do AI suy luận — cần kiểm tra lại.');
    if (answerSource === 'missing') noteParts.push('Không tìm thấy đáp án TLN trong PDF.');

    return {
      id: `tln_${num}`,
      number: num,
      question: String(item?.question ?? '').trim(),
      answer,
      answerSource,
      explanation: String(item?.explanation ?? '').trim(),
      image: '',
      pageNumber: Number.isInteger(Number(item?.pageNumber)) ? Number(item.pageNumber) : null,
      hasVisualElement: hasVisual,
      needsReview,
      reviewNote: noteParts.join(' '),
    };
  });

  const all = [...tn, ...ds, ...tln];
  const documentAnswersCount = all.filter((q) => q.answerSource === 'document').length;
  const aiInferredAnswersCount = all.filter((q) => q.answerSource === 'ai_inferred').length;
  const missingAnswersCount = all.filter((q) => q.answerSource === 'missing').length;
  const visualQuestionsCount = all.filter((q) => q.hasVisualElement).length;

  if (visualQuestionsCount > 0) {
    warnings.push({
      section: null,
      questionNumber: null,
      message: `Có ${visualQuestionsCount} câu chứa hình ảnh/đồ thị/biểu đồ. Vui lòng dùng nút "Cắt/Tải ảnh" ở Bước 2 để đính kèm ảnh gốc rõ nét.`,
    });
  }
  if (aiInferredAnswersCount > 0) {
    warnings.push({
      section: 'DA',
      questionNumber: null,
      message: `Có ${aiInferredAnswersCount} đáp án do AI suy luận (đã gắn nhãn riêng). Vui lòng đối chiếu lại trước khi xuất bản.`,
    });
  }

  return {
    title: String(safeObj.title ?? '').trim(),
    hasEmbeddedAnswerTable: Boolean(safeObj.hasEmbeddedAnswerTable),
    tn,
    ds,
    tln,
    warnings,
    summary: {
      tnCount: tn.length,
      dsCount: ds.length,
      tlnCount: tln.length,
      totalCount: all.length,
      documentAnswersCount,
      aiInferredAnswersCount,
      missingAnswersCount,
      visualQuestionsCount,
    },
  };
}

/**
 * Extracts structured exam questions & answer origins from a PDF using Gemini Interactions API.
 */
export async function parsePdfWithGemini({
  pdfBase64,
  env = {},
  allowAiInference = false,
  extractedTextHint = '',
  mode = 'auto',
}) {
  const apiKey = String(env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new PdfParseError(
      'Máy chủ chưa được cấu hình GEMINI_API_KEY. Vui lòng thêm GEMINI_API_KEY vào biến môi trường máy chủ (hoặc Settings > Secrets) để phân tích PDF bằng AI Vision.',
      'GEMINI_NOT_CONFIGURED',
      503
    );
  }

  const { base64 } = normalizePdfBase64(pdfBase64);

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });

  const userInstructions = [
    `Hãy trích xuất toàn bộ đề thi từ file PDF đính kèm theo cấu trúc JSON đã quy định.`,
    `Chế độ trích xuất: ${mode === 'ocr' ? 'PDF scan/hình ảnh (ưu tiên OCR & nhận diện bố cục bằng Vision)' : 'Tự động (kết hợp văn bản, bố cục nhiều cột và Vision)'}.`,
    allowAiInference
      ? 'Với câu hỏi KHÔNG có đáp án trong PDF: được phép giải và điền đáp án nhưng BẮT BUỘC đặt answerSource = "ai_inferred" và needsReview = true.'
      : 'Với câu hỏi KHÔNG có đáp án trong PDF: KHÔNG tự đoán, BẮT BUỘC để answer = "", answerSource = "missing" và needsReview = true.',
  ];

  const safeHint = typeof extractedTextHint === 'string' ? extractedTextHint.trim().slice(0, 12000) : '';
  if (safeHint) {
    userInstructions.push(
      `Tham khảo thêm lớp văn bản thô trích xuất được (vẫn ưu tiên đối chiếu trực tiếp từ hình ảnh trang PDF để giữ chính xác công thức, màu tô đáp án và bố cục nhiều cột):\n"""\n${safeHint}\n"""`
    );
  }

  let interaction;
  try {
    interaction = await ai.interactions.create({
      model: PDF_GEMINI_MODEL,
      store: false,
      system_instruction: PDF_SYSTEM_INSTRUCTION,
      input: [
        { type: 'text', text: userInstructions.join('\n\n') },
        {
          type: 'document',
          mime_type: 'application/pdf',
          data: base64,
        },
      ],
      generation_config: {
        thinking_level: 'medium',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: PDF_EXAM_RESPONSE_SCHEMA,
      },
    });
  } catch (err) {
    const status = Number(err?.status || err?.statusCode || 0);
    if (status === 429) {
      throw new PdfParseError(
        'Vượt giới hạn tốc độ gọi AI phân tích PDF. Vui lòng đợi vài giây rồi thử lại.',
        'GEMINI_RATE_LIMITED',
        429
      );
    }
    if (status === 401 || status === 403) {
      throw new PdfParseError(
        'GEMINI_API_KEY không hợp lệ hoặc chưa được cấp quyền truy cập mô hình.',
        'GEMINI_AUTH_ERROR',
        502
      );
    }
    throw new PdfParseError(
      'Không thể phân tích PDF qua Gemini AI lúc này. Vui lòng kiểm tra dung lượng/chất lượng PDF hoặc nhập bằng TXT.',
      'GEMINI_REQUEST_FAILED',
      502
    );
  }

  // Extract JSON text from Interactions API output
  const outputText =
    interaction?.outputs
      ?.filter((part) => part && part.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('')
      .trim() || '';

  if (!outputText) {
    throw new PdfParseError(
      'AI không trả về dữ liệu cấu trúc cho file PDF này. Vui lòng thử lại hoặc tách nhỏ số trang PDF.',
      'EMPTY_AI_RESPONSE',
      502
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(outputText);
  } catch {
    const jsonMatch = outputText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new PdfParseError(
        'Dữ liệu trả về từ AI không đúng định dạng JSON. Vui lòng thử lại.',
        'INVALID_AI_JSON',
        502
      );
    }
    try {
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      throw new PdfParseError(
        'Không thể đọc kết quả JSON từ AI. Vui lòng thử lại.',
        'INVALID_AI_JSON',
        502
      );
    }
  }

  const normalized = normalizeGeminiPdfResult(parsed, { allowAiInference });
  if (normalized.summary.totalCount === 0) {
    throw new PdfParseError(
      'Không nhận diện được câu hỏi nào trong file PDF. Vui lòng kiểm tra file scan hoặc độ nét trang.',
      'NO_QUESTIONS_FOUND',
      422
    );
  }

  return normalized;
}
