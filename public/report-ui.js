const SUBJECT_LABELS = {
    lichsu_hk1: "Lịch sử 12 – HK1",
    tinhoc_hk1: "Tin học 12 – HK1",
    toan_ontap: "Toán - Ôn Tập HK 1",
    vatly_ontap: "Vật Lý - Ôn Tập HK 1",
    sinhhoc_hk1: "Sinh Học - HK 1",
    tienganh_hk1: "Ôn KTTX Lần 4"
};

const REASON_OPTIONS = [
    { value: "wrong_answer", label: "Sai đáp án" },
    { value: "typo", label: "Lỗi chính tả / đề bài" },
    { value: "formula_image", label: "Lỗi công thức / hình ảnh" },
    { value: "other", label: "Lỗi khác" }
];

function injectStyles() {
    if (document.getElementById("beos-report-styles")) return;
    const style = document.createElement("style");
    style.id = "beos-report-styles";
    style.textContent = `
        .q-meta {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 7px;
            width: 100%;
        }

        .q-source,
        .q-src {
            display: inline-flex;
            align-items: center;
            padding: 4px 9px;
            border-radius: 8px;
            background: rgba(148, 163, 184, 0.1) !important;
            border: 1px solid rgba(148, 163, 184, 0.24) !important;
            color: #cbd5e1 !important;
            font-size: 0.72rem !important;
            font-weight: 600 !important;
            white-space: nowrap;
            flex-shrink: 0;
            line-height: 1.25;
        }

        .q-report-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            margin-left: auto;
            width: 28px;
            height: 28px;
            padding: 0;
            border-radius: 8px;
            background: transparent;
            border: 1px solid transparent;
            color: #64748b;
            opacity: 0.78;
            font-family: inherit;
            font-size: 0.88rem;
            line-height: 1;
            cursor: pointer;
            flex-shrink: 0;
            transition: opacity 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.12s ease;
        }

        .q-report-btn:hover,
        .q-report-btn:focus-visible {
            opacity: 1;
            background: rgba(251, 191, 36, 0.12);
            border-color: rgba(251, 191, 36, 0.3);
            color: #fbbf24;
            outline: none;
        }

        .q-report-btn:active {
            transform: scale(0.94);
        }

        .beos-report-backdrop {
            position: fixed;
            inset: 0;
            z-index: 2200;
            background: rgba(2, 6, 14, 0.78);
            backdrop-filter: blur(6px);
            -webkit-backdrop-filter: blur(6px);
            display: none;
            align-items: center;
            justify-content: center;
            padding: 16px;
        }

        .beos-report-backdrop.open {
            display: flex;
        }

        .beos-report-modal {
            width: 100%;
            max-width: 440px;
            background: #0b1426;
            border: 1px solid rgba(96, 165, 250, 0.28);
            border-radius: 18px;
            padding: 20px;
            box-shadow: 0 24px 64px rgba(0, 0, 0, 0.68);
            display: flex;
            flex-direction: column;
            gap: 14px;
            color: #f1f5f9;
            font-family: 'Plus Jakarta Sans', sans-serif;
        }

        .beos-report-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
        }

        .beos-report-title-wrap {
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .beos-report-icon {
            width: 36px;
            height: 36px;
            border-radius: 10px;
            background: rgba(251, 191, 36, 0.12);
            border: 1px solid rgba(251, 191, 36, 0.3);
            color: #fbbf24;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 0.95rem;
            flex-shrink: 0;
        }

        .beos-report-title {
            font-size: 1rem;
            font-weight: 800;
            color: #ffffff;
        }

        .beos-report-sub {
            font-size: 0.75rem;
            color: #94a3b8;
            margin-top: 2px;
        }

        .beos-report-close {
            width: 32px;
            height: 32px;
            border-radius: 9px;
            border: 1px solid rgba(59, 130, 246, 0.2);
            background: transparent;
            color: #94a3b8;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }

        .beos-report-close:hover {
            background: #101e38;
            color: #ffffff;
        }

        .beos-report-info {
            padding: 10px 12px;
            border-radius: 11px;
            background: rgba(5, 10, 20, 0.72);
            border: 1px solid rgba(59, 130, 246, 0.16);
            font-size: 0.78rem;
            color: #cbd5e1;
            line-height: 1.45;
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        .beos-report-preview {
            color: #94a3b8;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            word-break: break-word;
        }

        .beos-report-label {
            font-size: 0.75rem;
            font-weight: 700;
            color: #cbd5e1;
            margin-bottom: 6px;
            display: block;
        }

        .beos-report-reasons {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
        }

        .beos-reason-btn {
            padding: 9px 10px;
            border-radius: 10px;
            border: 1px solid rgba(59, 130, 246, 0.2);
            background: rgba(5, 10, 20, 0.65);
            color: #cbd5e1;
            font-family: inherit;
            font-size: 0.78rem;
            font-weight: 600;
            cursor: pointer;
            text-align: center;
            transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .beos-reason-btn:hover {
            border-color: rgba(96, 165, 250, 0.45);
            color: #ffffff;
        }

        .beos-reason-btn.active {
            background: rgba(37, 99, 235, 0.22);
            border-color: #60a5fa;
            color: #dbeafe;
        }

        .beos-report-note {
            width: 100%;
            min-height: 76px;
            resize: vertical;
            padding: 10px 12px;
            border-radius: 11px;
            border: 1px solid rgba(59, 130, 246, 0.22);
            background: rgba(5, 10, 20, 0.75);
            color: #f1f5f9;
            font-family: inherit;
            font-size: 0.84rem;
            line-height: 1.45;
            outline: none;
        }

        .beos-report-note:focus {
            border-color: #60a5fa;
        }

        .beos-report-status {
            display: none;
            padding: 9px 12px;
            border-radius: 10px;
            font-size: 0.8rem;
            font-weight: 600;
            line-height: 1.4;
        }

        .beos-report-status.error {
            display: block;
            background: rgba(239, 68, 68, 0.14);
            border: 1px solid rgba(248, 113, 113, 0.38);
            color: #fecaca;
        }

        .beos-report-status.success {
            display: block;
            background: rgba(16, 185, 129, 0.14);
            border: 1px solid rgba(52, 211, 153, 0.38);
            color: #a7f3d0;
        }

        .beos-report-actions {
            display: flex;
            gap: 10px;
            margin-top: 2px;
        }

        .beos-report-btn-cancel,
        .beos-report-btn-submit {
            flex: 1;
            padding: 10px 14px;
            border-radius: 11px;
            font-family: inherit;
            font-size: 0.84rem;
            font-weight: 700;
            cursor: pointer;
        }

        .beos-report-btn-cancel {
            background: rgba(5, 10, 20, 0.7);
            border: 1px solid rgba(59, 130, 246, 0.2);
            color: #cbd5e1;
        }

        .beos-report-btn-submit {
            background: #2563eb;
            border: 1px solid rgba(96, 165, 250, 0.42);
            color: #ffffff;
        }

        .beos-report-btn-submit:disabled {
            opacity: 0.6;
            cursor: not-allowed;
        }
    `;
    document.head.appendChild(style);
}

function stripTagsToPlain(raw) {
    const tmp = document.createElement("div");
    tmp.innerHTML = String(raw || "");
    return (tmp.textContent || tmp.innerText || "").replace(/\s+/g, " ").trim().slice(0, 300);
}

let activePayload = null;
let selectedReason = "wrong_answer";
let modalEl = null;

function ensureModal() {
    if (modalEl) return modalEl;
    const backdrop = document.createElement("div");
    backdrop.className = "beos-report-backdrop";
    backdrop.id = "beos-report-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "beos-report-heading");

    backdrop.innerHTML = `
        <div class="beos-report-modal">
            <div class="beos-report-head">
                <div class="beos-report-title-wrap">
                    <div class="beos-report-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
                    <div>
                        <div class="beos-report-title" id="beos-report-heading">Báo lỗi câu hỏi</div>
                        <div class="beos-report-sub" id="beos-report-sub"></div>
                    </div>
                </div>
                <button type="button" class="beos-report-close" id="beos-report-close" aria-label="Đóng">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="beos-report-info">
                <strong id="beos-report-meta"></strong>
                <span class="beos-report-preview" id="beos-report-preview"></span>
            </div>
            <div>
                <span class="beos-report-label">Loại lỗi gặp phải</span>
                <div class="beos-report-reasons" id="beos-report-reasons">
                    ${REASON_OPTIONS.map((opt) =>
                        `<button type="button" class="beos-reason-btn${opt.value === selectedReason ? " active" : ""}" data-reason="${opt.value}">${opt.label}</button>`
                    ).join("")}
                </div>
            </div>
            <div>
                <label class="beos-report-label" for="beos-report-note">Ghi chú thêm (tùy chọn)</label>
                <textarea class="beos-report-note" id="beos-report-note" maxlength="500" placeholder="Ví dụ: Đáp án đúng phải là B vì..."></textarea>
            </div>
            <div class="beos-report-status" id="beos-report-status" role="alert"></div>
            <div class="beos-report-actions">
                <button type="button" class="beos-report-btn-cancel" id="beos-report-cancel">Hủy</button>
                <button type="button" class="beos-report-btn-submit" id="beos-report-submit">
                    <i class="fa-solid fa-paper-plane"></i> Gửi báo lỗi
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(backdrop);

    const closeModal = () => {
        backdrop.classList.remove("open");
        activePayload = null;
    };

    backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal();
    });
    backdrop.querySelector("#beos-report-close").addEventListener("click", closeModal);
    backdrop.querySelector("#beos-report-cancel").addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && backdrop.classList.contains("open")) closeModal();
    });

    backdrop.querySelectorAll(".beos-reason-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            selectedReason = btn.dataset.reason;
            backdrop.querySelectorAll(".beos-reason-btn").forEach((b) => {
                b.classList.toggle("active", b === btn);
            });
        });
    });

    backdrop.querySelector("#beos-report-submit").addEventListener("click", async () => {
        if (!activePayload) return;
        const statusEl = backdrop.querySelector("#beos-report-status");
        const submitBtn = backdrop.querySelector("#beos-report-submit");
        const noteEl = backdrop.querySelector("#beos-report-note");

        statusEl.className = "beos-report-status";
        statusEl.textContent = "";

        let token = null;
        if (typeof window.BEOS_GET_ID_TOKEN === "function") {
            try {
                token = await window.BEOS_GET_ID_TOKEN();
            } catch {
                token = null;
            }
        }
        if (!token) {
            statusEl.className = "beos-report-status error";
            statusEl.textContent = "Bạn cần đăng nhập để gửi báo lỗi câu hỏi.";
            return;
        }

        const note = noteEl.value.trim();
        if (selectedReason === "other" && note.length < 3) {
            statusEl.className = "beos-report-status error";
            statusEl.textContent = "Vui lòng mô tả ngắn gọn lỗi bạn gặp phải.";
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Đang gửi...";

        try {
            const res = await fetch("/api/giftcode/reports/submit", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...activePayload,
                    reason: selectedReason,
                    note
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.ok) {
                statusEl.className = "beos-report-status error";
                statusEl.textContent = data.error || "Không thể gửi báo lỗi lúc này.";
                return;
            }
            statusEl.className = "beos-report-status success";
            statusEl.textContent = "Đã gửi báo lỗi thành công. Cảm ơn bạn đã góp ý!";
            noteEl.value = "";
            setTimeout(() => {
                if (backdrop.classList.contains("open")) closeModal();
            }, 1300);
        } catch {
            statusEl.className = "beos-report-status error";
            statusEl.textContent = "Lỗi kết nối máy chủ. Vui lòng thử lại.";
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Gửi báo lỗi`;
        }
    });

    modalEl = backdrop;
    return backdrop;
}

window.openQuestionReport = function openQuestionReport(payload) {
    if (!payload || typeof payload !== "object") return;
    const backdrop = ensureModal();
    activePayload = {
        subject: String(payload.subject || ""),
        section: String(payload.section || "TN"),
        questionId: String(payload.questionId ?? ""),
        questionNum: Number.isInteger(Number(payload.questionNum)) ? Number(payload.questionNum) : null,
        source: String(payload.source || "").replace(/\b20(\d{2})\s*[-–]\s*20(\d{2})\b/g, "$1-$2").slice(0, 120),
        questionPreview: stripTagsToPlain(payload.preview || "")
    };

    selectedReason = "wrong_answer";
    backdrop.querySelectorAll(".beos-reason-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.reason === selectedReason);
    });
    backdrop.querySelector("#beos-report-note").value = "";
    const statusEl = backdrop.querySelector("#beos-report-status");
    statusEl.className = "beos-report-status";
    statusEl.textContent = "";

    const subjectLabel = SUBJECT_LABELS[activePayload.subject] || activePayload.subject;
    backdrop.querySelector("#beos-report-sub").textContent = `${subjectLabel} • Phần ${activePayload.section}`;
    const metaParts = [];
    if (activePayload.questionNum) metaParts.push(`Câu ${activePayload.questionNum}`);
    if (activePayload.questionId) metaParts.push(`ID: ${activePayload.questionId}`);
    if (activePayload.source) metaParts.push(activePayload.source);
    backdrop.querySelector("#beos-report-meta").textContent = metaParts.join(" • ");
    backdrop.querySelector("#beos-report-preview").textContent = activePayload.questionPreview || "(Không có xem trước)";

    backdrop.classList.add("open");
};

injectStyles();

document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-report-kind]");
    if (!btn) return;
    const kind = btn.getAttribute("data-report-kind");
    const idx = Number(btn.getAttribute("data-report-idx"));
    if (typeof window.BEOS_GET_REPORT_DATA === "function") {
        const data = window.BEOS_GET_REPORT_DATA(kind, idx);
        if (data) window.openQuestionReport(data);
    }
});

/* ===== Floating Quick Palette & Submit Button (Mobile / Tablet) ===== */
function initExamFab() {
    const paletteBox = document.getElementById("palette-box");
    if (!paletteBox || document.getElementById("beos-exam-fab")) return;

    if (!document.getElementById("beos-exam-fab-styles")) {
        const style = document.createElement("style");
        style.id = "beos-exam-fab-styles";
        style.textContent = `
            .beos-exam-fab {
                position: fixed;
                right: 16px;
                bottom: calc(16px + env(safe-area-inset-bottom, 0px));
                z-index: 1800;
                width: 48px;
                height: 48px;
                padding: 0;
                border-radius: 50%;
                border: 1px solid rgba(96, 165, 250, 0.42);
                background: rgba(15, 29, 56, 0.94);
                color: #e2e8f0;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(15, 23, 42, 0.35);
                backdrop-filter: blur(10px);
                -webkit-backdrop-filter: blur(10px);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: transform 0.14s ease, border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease;
            }

            .beos-exam-fab svg {
                width: 20px;
                height: 20px;
            }

            .beos-exam-fab:hover,
            .beos-exam-fab:focus-visible {
                background: rgba(23, 42, 79, 0.98);
                border-color: #60a5fa;
                color: #ffffff;
                outline: none;
            }

            .beos-exam-fab:active {
                transform: scale(0.93);
            }

            .beos-fab-backdrop {
                position: fixed;
                inset: 0;
                z-index: 2050;
                background: rgba(2, 6, 14, 0.6);
                backdrop-filter: blur(4px);
                -webkit-backdrop-filter: blur(4px);
                display: none;
                align-items: flex-end;
                justify-content: flex-end;
                padding: 12px 14px calc(72px + env(safe-area-inset-bottom, 0px));
            }

            .beos-fab-backdrop.open {
                display: flex;
            }

            .beos-fab-sheet {
                width: 100%;
                max-width: 320px;
                max-height: 62vh;
                background: #0b1426;
                border: 1px solid rgba(96, 165, 250, 0.3);
                border-radius: 16px;
                padding: 12px;
                box-shadow: 0 20px 52px rgba(0, 0, 0, 0.7);
                display: flex;
                flex-direction: column;
                gap: 8px;
                color: #f1f5f9;
                font-family: 'Plus Jakarta Sans', sans-serif;
            }

            .beos-fab-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                padding-bottom: 8px;
                border-bottom: 1px solid rgba(59, 130, 246, 0.14);
            }

            .beos-fab-title-wrap {
                display: flex;
                align-items: center;
                gap: 6px;
                min-width: 0;
                flex-wrap: wrap;
            }

            .beos-fab-title {
                font-size: 0.85rem;
                font-weight: 800;
                color: #ffffff;
                white-space: nowrap;
            }

            .beos-fab-count {
                font-size: 0.68rem;
                font-weight: 700;
                color: #93c5fd;
                background: rgba(37, 99, 235, 0.18);
                border: 1px solid rgba(96, 165, 250, 0.28);
                padding: 1px 6px;
                border-radius: 999px;
                white-space: nowrap;
            }

            .beos-fab-head-actions {
                display: flex;
                align-items: center;
                gap: 5px;
                flex-shrink: 0;
            }

            .beos-fab-submit {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
                padding: 5px 9px;
                border-radius: 8px;
                border: 1px solid rgba(96, 165, 250, 0.42);
                background: #2563eb;
                color: #ffffff;
                font-family: inherit;
                font-size: 0.72rem;
                font-weight: 700;
                line-height: 1.2;
                white-space: nowrap;
                cursor: pointer;
                transition: background-color 0.15s ease, transform 0.12s ease;
            }

            .beos-fab-submit:hover {
                background: #1d4ed8;
            }

            .beos-fab-submit:active {
                transform: scale(0.96);
            }

            .beos-fab-close {
                width: 26px;
                height: 26px;
                border-radius: 8px;
                border: 1px solid rgba(59, 130, 246, 0.2);
                background: transparent;
                color: #94a3b8;
                font-size: 0.78rem;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }

            .beos-fab-close:hover {
                background: #101e38;
                color: #ffffff;
            }

            .beos-fab-body {
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 7px;
                padding-right: 2px;
            }

            .beos-fab-body .palette-grid {
                display: grid;
                grid-template-columns: repeat(6, minmax(0, 1fr));
                gap: 5px;
            }

            .beos-fab-body .p-btn {
                height: 29px;
                min-height: 29px;
                padding: 0;
                font-size: 0.73rem;
                border-radius: 7px;
            }

            .beos-fab-body .palette-label {
                font-size: 0.7rem;
                font-weight: 700;
                color: #94a3b8;
                margin-top: 2px;
            }

            .beos-fab-body .palette-legend {
                margin-top: 2px;
                gap: 8px;
                font-size: 0.68rem;
            }

            /* Unanswered Warning Modal */
            .beos-warn-backdrop {
                position: fixed;
                inset: 0;
                z-index: 2300;
                background: rgba(2, 6, 14, 0.78);
                backdrop-filter: blur(6px);
                -webkit-backdrop-filter: blur(6px);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
            }

            .beos-warn-backdrop.open {
                display: flex;
            }

            .beos-warn-modal {
                width: 100%;
                max-width: 400px;
                background: #0b1426;
                border: 1px solid rgba(251, 191, 36, 0.34);
                border-radius: 18px;
                padding: 18px;
                box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72);
                display: flex;
                flex-direction: column;
                gap: 12px;
                color: #f1f5f9;
                font-family: 'Plus Jakarta Sans', sans-serif;
            }

            .beos-warn-head {
                display: flex;
                align-items: center;
                gap: 10px;
            }

            .beos-warn-icon {
                width: 36px;
                height: 36px;
                border-radius: 10px;
                background: rgba(251, 191, 36, 0.14);
                border: 1px solid rgba(251, 191, 36, 0.34);
                color: #fbbf24;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 0.95rem;
                flex-shrink: 0;
            }

            .beos-warn-title {
                font-size: 0.96rem;
                font-weight: 800;
                color: #ffffff;
            }

            .beos-warn-sub {
                font-size: 0.78rem;
                color: #cbd5e1;
                line-height: 1.45;
                margin-top: 2px;
            }

            .beos-warn-list {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                max-height: 150px;
                overflow-y: auto;
                padding: 10px;
                border-radius: 11px;
                background: rgba(5, 10, 20, 0.72);
                border: 1px solid rgba(59, 130, 246, 0.16);
            }

            .beos-warn-chip {
                padding: 4px 8px;
                border-radius: 7px;
                background: rgba(251, 191, 36, 0.1);
                border: 1px solid rgba(251, 191, 36, 0.28);
                color: #fde68a;
                font-family: inherit;
                font-size: 0.73rem;
                font-weight: 700;
                cursor: pointer;
                transition: background-color 0.14s ease, border-color 0.14s ease;
            }

            .beos-warn-chip:hover {
                background: rgba(251, 191, 36, 0.22);
                border-color: rgba(251, 191, 36, 0.52);
            }

            .beos-warn-actions {
                display: flex;
                gap: 8px;
                margin-top: 2px;
            }

            .beos-warn-btn-continue,
            .beos-warn-btn-submit {
                flex: 1;
                padding: 10px 12px;
                border-radius: 11px;
                font-family: inherit;
                font-size: 0.82rem;
                font-weight: 700;
                cursor: pointer;
            }

            .beos-warn-btn-continue {
                background: #2563eb;
                border: 1px solid rgba(96, 165, 250, 0.42);
                color: #ffffff;
            }

            .beos-warn-btn-submit {
                background: rgba(5, 10, 20, 0.7);
                border: 1px solid rgba(251, 191, 36, 0.34);
                color: #fde68a;
            }

            .beos-warn-btn-submit:hover {
                background: rgba(251, 191, 36, 0.12);
            }

            @media (min-width: 1024px) {
                .beos-exam-fab,
                .beos-fab-backdrop {
                    display: none !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    const isBtnDone = (btn) =>
        btn.classList.contains("answered") ||
        btn.classList.contains("correct") ||
        btn.classList.contains("wrong") ||
        btn.classList.contains("partial");

    const getUnansweredItems = () => {
        const missing = [];
        const sections = [
            { id: "palette-mcq", label: "TN" },
            { id: "palette-tf", label: "ĐS" },
            { id: "palette-sa", label: "TLN" }
        ];
        sections.forEach((sec) => {
            const grid = document.getElementById(sec.id);
            if (!grid) return;
            grid.querySelectorAll(".p-btn").forEach((btn) => {
                if (!isBtnDone(btn)) {
                    missing.push({ label: `${sec.label} ${btn.textContent.trim()}`, origBtn: btn });
                }
            });
        });
        return missing;
    };

    // Unanswered warning modal (shared across PC sidebar, mobile bottom & FAB sheet)
    let bypassSubmitWarning = false;
    const warnBackdrop = document.createElement("div");
    warnBackdrop.className = "beos-warn-backdrop";
    warnBackdrop.id = "beos-warn-backdrop";
    warnBackdrop.setAttribute("role", "alertdialog");
    warnBackdrop.setAttribute("aria-modal", "true");
    warnBackdrop.setAttribute("aria-labelledby", "beos-warn-heading");
    warnBackdrop.innerHTML = `
        <div class="beos-warn-modal">
            <div class="beos-warn-head">
                <div class="beos-warn-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
                <div>
                    <div class="beos-warn-title" id="beos-warn-heading">Bạn còn câu chưa làm</div>
                    <div class="beos-warn-sub" id="beos-warn-sub"></div>
                </div>
            </div>
            <div class="beos-warn-list" id="beos-warn-list"></div>
            <div class="beos-warn-actions">
                <button type="button" class="beos-warn-btn-submit" id="beos-warn-submit">Vẫn nộp bài</button>
                <button type="button" class="beos-warn-btn-continue" id="beos-warn-continue">Làm tiếp</button>
            </div>
        </div>
    `;
    const warnSubEl = warnBackdrop.querySelector("#beos-warn-sub");
    const warnListEl = warnBackdrop.querySelector("#beos-warn-list");
    const closeWarn = () => {
        warnBackdrop.classList.remove("open");
        warnListEl.innerHTML = "";
    };
    const openWarn = (missing) => {
        warnSubEl.textContent = `Còn ${missing.length} câu chưa hoàn thành (Đúng/Sai tính đủ khi chọn cả 4 ý). Chạm vào số câu để chuyển nhanh:`;
        warnListEl.innerHTML = "";
        missing.forEach((item) => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "beos-warn-chip";
            chip.textContent = item.label;
            chip.addEventListener("click", () => {
                closeWarn();
                item.origBtn.click();
            });
            warnListEl.appendChild(chip);
        });
        warnBackdrop.classList.add("open");
    };
    warnBackdrop.addEventListener("click", (e) => {
        if (e.target === warnBackdrop) closeWarn();
    });
    warnBackdrop.querySelector("#beos-warn-continue").addEventListener("click", closeWarn);
    warnBackdrop.querySelector("#beos-warn-submit").addEventListener("click", () => {
        closeWarn();
        const origSubmit = document.getElementById("submit-btn");
        if (origSubmit) {
            bypassSubmitWarning = true;
            try {
                origSubmit.click();
            } finally {
                bypassSubmitWarning = false;
            }
        }
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && warnBackdrop.classList.contains("open")) closeWarn();
    });
    document.body.appendChild(warnBackdrop);

    // Intercept manual clicks on #submit-btn (timer calls submitExam() directly so auto-submit is unaffected)
    document.addEventListener(
        "click",
        (e) => {
            if (bypassSubmitWarning) return;
            const submitEl = e.target.closest("#submit-btn");
            if (!submitEl) return;
            const missing = getUnansweredItems();
            if (missing.length > 0) {
                e.preventDefault();
                e.stopImmediatePropagation();
                openWarn(missing);
            }
        },
        true
    );

    const fab = document.createElement("button");
    fab.type = "button";
    fab.id = "beos-exam-fab";
    fab.className = "beos-exam-fab";
    fab.setAttribute("aria-label", "Mở bảng câu hỏi và nộp bài");
    fab.title = "Bảng câu hỏi & Nộp bài";
    fab.innerHTML = `
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="4" y="4" width="6.5" height="6.5" rx="1.6"></rect>
            <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"></rect>
            <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"></rect>
            <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"></rect>
        </svg>
    `;

    const backdrop = document.createElement("div");
    backdrop.className = "beos-fab-backdrop";
    backdrop.id = "beos-fab-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "beos-fab-heading");
    backdrop.innerHTML = `
        <div class="beos-fab-sheet">
            <div class="beos-fab-head">
                <div class="beos-fab-title-wrap">
                    <span class="beos-fab-title" id="beos-fab-heading">Bảng câu hỏi</span>
                    <span class="beos-fab-count" id="beos-fab-count"></span>
                </div>
                <div class="beos-fab-head-actions">
                    <div id="beos-fab-action-slot"></div>
                    <button type="button" class="beos-fab-close" id="beos-fab-close" aria-label="Đóng">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>
            <div class="beos-fab-body" id="beos-fab-body"></div>
        </div>
    `;

    const bodyEl = backdrop.querySelector("#beos-fab-body");
    const countEl = backdrop.querySelector("#beos-fab-count");
    const actionSlotEl = backdrop.querySelector("#beos-fab-action-slot");

    const closeSheet = () => {
        backdrop.classList.remove("open");
        bodyEl.innerHTML = "";
        actionSlotEl.innerHTML = "";
    };

    const openSheet = () => {
        bodyEl.innerHTML = "";
        actionSlotEl.innerHTML = "";

        let total = 0;
        let done = 0;

        Array.from(paletteBox.children).forEach((child) => {
            if (child.classList.contains("palette-label")) {
                const lbl = child.cloneNode(true);
                lbl.style.marginTop = "";
                bodyEl.appendChild(lbl);
            } else if (child.classList.contains("palette-grid")) {
                const grid = document.createElement("div");
                grid.className = "palette-grid";
                Array.from(child.querySelectorAll(".p-btn")).forEach((origBtn) => {
                    total++;
                    if (isBtnDone(origBtn)) done++;
                    const clone = document.createElement("button");
                    clone.type = "button";
                    clone.className = origBtn.className;
                    clone.textContent = origBtn.textContent;
                    clone.addEventListener("click", () => {
                        closeSheet();
                        origBtn.click();
                    });
                    grid.appendChild(clone);
                });
                bodyEl.appendChild(grid);
            } else if (child.classList.contains("palette-legend")) {
                bodyEl.appendChild(child.cloneNode(true));
            }
        });

        countEl.textContent = total > 0 ? `${done}/${total}` : "";

        const origSubmit = document.getElementById("submit-btn");
        const origNew = document.getElementById("new-exam-btn-bottom");
        const submitVisible = origSubmit && window.getComputedStyle(origSubmit).display !== "none";
        const sourceAction = submitVisible ? origSubmit : origNew;
        if (sourceAction) {
            const actionBtn = document.createElement("button");
            actionBtn.type = "button";
            actionBtn.className = "beos-fab-submit";
            actionBtn.innerHTML = sourceAction.innerHTML;
            actionBtn.addEventListener("click", () => {
                closeSheet();
                sourceAction.click();
            });
            actionSlotEl.appendChild(actionBtn);
        }

        backdrop.classList.add("open");
    };

    fab.addEventListener("click", openSheet);
    backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeSheet();
    });
    backdrop.querySelector("#beos-fab-close").addEventListener("click", closeSheet);
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && backdrop.classList.contains("open")) closeSheet();
    });

    document.body.appendChild(fab);
    document.body.appendChild(backdrop);
}

initExamFab();

/* ===== Topbar Quick Submit Button (after Timer) ===== */
function initTopbarSubmit() {
    const timerPill = document.querySelector(".topbar .timer-pill");
    const origSubmit = document.getElementById("submit-btn");
    if (!timerPill || !origSubmit || !timerPill.parentElement) return;
    if (document.getElementById("beos-topbar-submit")) return;

    if (!document.getElementById("beos-topbar-submit-styles")) {
        const style = document.createElement("style");
        style.id = "beos-topbar-submit-styles";
        style.textContent = `
            .beos-topbar-submit {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                padding: 7px 12px;
                border-radius: 10px;
                border: 1px solid rgba(96, 165, 250, 0.45);
                background: #2563eb;
                color: #ffffff;
                font-family: inherit;
                font-size: 0.8rem;
                font-weight: 800;
                line-height: 1.2;
                white-space: nowrap;
                cursor: pointer;
                flex-shrink: 0;
                transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
            }
            .beos-topbar-submit:hover:not(:disabled) {
                background: #1d4ed8;
                border-color: rgba(147, 197, 253, 0.7);
            }
            .beos-topbar-submit:active:not(:disabled) {
                transform: scale(0.96);
            }
            .beos-topbar-submit:disabled {
                opacity: 0.6;
                cursor: not-allowed;
            }
            .beos-topbar-submit.is-hidden {
                display: none;
            }
            @media (max-width: 520px) {
                .beos-topbar-submit {
                    padding: 6px 10px;
                    font-size: 0.76rem;
                    gap: 5px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "beos-topbar-submit";
    btn.className = "beos-topbar-submit";
    btn.setAttribute("aria-label", "Nộp bài");
    btn.innerHTML = `<i class="fa-solid fa-paper-plane" aria-hidden="true"></i><span>Nộp bài</span>`;

    const syncState = () => {
        const isHidden = origSubmit.hidden || window.getComputedStyle(origSubmit).display === "none";
        btn.classList.toggle("is-hidden", isHidden);
        btn.disabled = Boolean(origSubmit.disabled);
    };

    btn.addEventListener("click", () => {
        syncState();
        if (btn.classList.contains("is-hidden") || btn.disabled) return;
        origSubmit.click();
    });

    timerPill.parentElement.insertBefore(btn, timerPill.nextSibling);
    syncState();

    const observer = new MutationObserver(syncState);
    observer.observe(origSubmit, {
        attributes: true,
        attributeFilter: ["style", "class", "hidden", "disabled"]
    });
}

initTopbarSubmit();

/* ===== Perfect 10-Point Fireworks Celebration ===== */
function launchPerfectScoreFireworks() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }
    const existing = document.getElementById("beos-fireworks-canvas");
    if (existing) existing.remove();

    const canvas = document.createElement("canvas");
    canvas.id = "beos-fireworks-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2400;";
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) {
        canvas.remove();
        return;
    }

    const isLowEnd =
        (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4) ||
        (typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4) ||
        window.innerWidth < 640;

    const dpr = Math.min(window.devicePixelRatio || 1, isLowEnd ? 1.25 : 1.75);
    const maxLiveParticles = isLowEnd ? 160 : 300;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const colors = [
        "#fbbf24", "#fde68a", "#60a5fa", "#34d399",
        "#fb7185", "#a78bfa", "#f97316", "#38bdf8"
    ];
    const particles = [];

    const spawnBurst = (cx, cy, count, dualRing = false) => {
        const room = maxLiveParticles - particles.length;
        if (room <= 4) return;
        const actual = Math.min(count, room);
        const baseColor = colors[Math.floor(Math.random() * colors.length)];
        const altColor = colors[Math.floor(Math.random() * colors.length)];

        for (let i = 0; i < actual; i++) {
            const isInner = dualRing && i % 3 === 0;
            const angle = (Math.PI * 2 * i) / actual + (Math.random() - 0.5) * 0.24;
            const speed = isInner
                ? 1.1 + Math.random() * 1.9
                : 2.0 + Math.random() * 4.2;
            particles.push({
                x: cx,
                y: cy,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - (isInner ? 0.25 : 0.7),
                alpha: 1,
                decay: (isInner ? 0.015 : 0.011) + Math.random() * 0.011,
                size: isInner ? 1.9 + Math.random() * 1.6 : 2.3 + Math.random() * 2.4,
                color: i % 3 === 0 ? altColor : baseColor
            });
        }
    };

    const schedule = isLowEnd
        ? [
            { delay: 0,    x: 0.22, y: 0.28, count: 24, dual: false },
            { delay: 220,  x: 0.78, y: 0.25, count: 24, dual: false },
            { delay: 520,  x: 0.50, y: 0.20, count: 30, dual: true },
            { delay: 920,  x: 0.30, y: 0.38, count: 22, dual: false },
            { delay: 1180, x: 0.70, y: 0.35, count: 22, dual: false },
            { delay: 1580, x: 0.18, y: 0.22, count: 24, dual: false },
            { delay: 1840, x: 0.82, y: 0.22, count: 24, dual: false },
            { delay: 2220, x: 0.50, y: 0.26, count: 32, dual: true }
        ]
        : [
            { delay: 0,    x: 0.20, y: 0.28, count: 36, dual: true },
            { delay: 190,  x: 0.80, y: 0.24, count: 36, dual: true },
            { delay: 460,  x: 0.50, y: 0.19, count: 48, dual: true },
            { delay: 780,  x: 0.34, y: 0.36, count: 32, dual: false },
            { delay: 980,  x: 0.67, y: 0.33, count: 32, dual: false },
            { delay: 1320, x: 0.14, y: 0.22, count: 34, dual: false },
            { delay: 1520, x: 0.86, y: 0.22, count: 34, dual: false },
            { delay: 1860, x: 0.38, y: 0.24, count: 38, dual: true },
            { delay: 2060, x: 0.62, y: 0.24, count: 38, dual: true },
            { delay: 2400, x: 0.50, y: 0.20, count: 52, dual: true }
        ];

    const timers = schedule.map((b) =>
        setTimeout(() => {
            if (!document.hidden) {
                spawnBurst(width * b.x, height * b.y, b.count, b.dual);
            }
        }, b.delay)
    );

    const startTime = performance.now();
    const maxDuration = 4600;
    let lastTime = startTime;
    let rafId = 0;

    const tick = (now) => {
        const dt = Math.min(34, Math.max(8, now - lastTime)) / 16.67;
        lastTime = now;

        ctx.clearRect(0, 0, width, height);

        const drag = Math.pow(0.985, dt);
        const gravity = 0.068 * dt;

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += gravity;
            p.vx *= drag;
            p.vy *= drag;
            p.alpha -= p.decay * dt;

            if (p.alpha <= 0) {
                particles[i] = particles[particles.length - 1];
                particles.pop();
                continue;
            }

            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            if (isLowEnd) {
                const s = p.size * 1.65;
                ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1;

        if (now - startTime < maxDuration || particles.length > 0) {
            rafId = requestAnimationFrame(tick);
        } else {
            cleanup();
        }
    };

    const cleanup = () => {
        cancelAnimationFrame(rafId);
        timers.forEach(clearTimeout);
        window.removeEventListener("resize", resize);
        canvas.remove();
    };

    rafId = requestAnimationFrame(tick);
}

function initPerfectScoreFireworks() {
    const resultCard = document.getElementById("result-card");
    const resultScore = document.getElementById("result-score");
    if (!resultCard || !resultScore) return;

    const parseScore = () => {
        const raw = (resultScore.textContent || "").trim().replace(",", ".");
        const m = raw.match(/(\d+(?:\.\d+)?)/);
        return m ? parseFloat(m[1]) : NaN;
    };

    let wasVisible = resultCard.classList.contains("show");
    let celebrated = false;

    const checkState = () => {
        const isVisible = resultCard.classList.contains("show");
        if (!isVisible) {
            wasVisible = false;
            celebrated = false;
            return;
        }
        if (wasVisible && celebrated) return;
        wasVisible = true;
        const score = parseScore();
        if (Number.isFinite(score) && score >= 9.999 && !celebrated) {
            celebrated = true;
            setTimeout(launchPerfectScoreFireworks, 120);
        }
    };

    const observer = new MutationObserver(checkState);
    observer.observe(resultCard, { attributes: true, attributeFilter: ["class"] });
    observer.observe(resultScore, { childList: true, characterData: true, subtree: true });
}

initPerfectScoreFireworks();
