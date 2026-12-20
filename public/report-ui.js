const SUBJECT_LABELS = {
    lichsu_hk1: "Lịch sử 12 – HK1",
    tinhoc_hk1: "Tin học 12 – HK1",
    toan_ontap: "Toán - Ôn Tập HK 1",
    vatly_ontap: "Vật Lý - Ôn Tập HK 1"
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
