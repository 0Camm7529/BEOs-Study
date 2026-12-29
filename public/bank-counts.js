(function () {
    "use strict";

    const BANK_SOURCES = [
        {
            subject: "lichsu_hk1",
            url: "/home/lichsu/testck1.html",
            sections: {
                TN: ["const BANK_MCQ ="],
                DS: ["const BANK_TF ="],
            },
        },
        {
            subject: "tinhoc_hk1",
            url: "/home/tinhoc/testck1.html",
            sections: {
                TN: ["const BANK_MCQ ="],
                DS: ["const BANK_TF ="],
            },
        },
        {
            subject: "toan_ontap",
            url: "/home/toan/bank_ch12.js",
            sections: {
                TN: ["window.BANK_MCQ_CH1 =", "window.BANK_MCQ_CH2 ="],
                DS: ["window.BANK_TF_CH1 =", "window.BANK_TF_CH2 ="],
                TLN: ["window.BANK_SA_CH1 =", "window.BANK_SA_CH2 ="],
            },
        },
        {
            subject: "vatly_ontap",
            url: "/home/vatly/bank_vl12.js",
            sections: {
                TN: ["window.VL12_MCQ ="],
                DS: ["window.VL12_TF ="],
                TLN: ["window.VL12_SA ="],
            },
        },
        {
            subject: "sinhhoc_hk1",
            url: "/home/sinhhoc/bank_sh12.js",
            sections: {
                TN: ["window.SH12_MCQ ="],
                DS: ["window.SH12_TF ="],
                TLN: ["window.SH12_SA ="],
            },
        },
        {
            subject: "tienganh_hk1",
            url: "/home/av/bank_kttx4.js",
            sections: {
                TN: ["window.AV_KTTX4_MCQ ="],
            },
        },
    ];

    const CACHE_KEY = "beos_live_bank_counts_v1";

    function extractBalancedArray(src, marker) {
        const idx = src.indexOf(marker);
        if (idx === -1) return "";
        const start = src.indexOf("[", idx + marker.length);
        if (start === -1) return "";
        let depth = 0;
        let inStr = null;
        let esc = false;
        for (let i = start; i < src.length; i++) {
            const ch = src[i];
            if (inStr) {
                if (esc) { esc = false; continue; }
                if (ch === "\\") { esc = true; continue; }
                if (ch === inStr) inStr = null;
                continue;
            }
            if (ch === '"' || ch === "'" || ch === "`") {
                inStr = ch;
                continue;
            }
            if (ch === "[") depth++;
            else if (ch === "]") {
                depth--;
                if (depth === 0) return src.slice(start, i + 1);
            }
        }
        return "";
    }

    function extractIdsFromArray(arrText) {
        const ids = new Set();
        if (!arrText) return ids;
        const re = /(?:\{|,)\s*["']?id["']?\s*:\s*["']([^"']+)["']/g;
        let m;
        while ((m = re.exec(arrText)) !== null) {
            if (m[1]) ids.add(m[1]);
        }
        return ids;
    }

    function formatBankTag(c, includeSa) {
        const parts = [`${c.TN} TN`];
        if (c.DS > 0) parts.push(`${c.DS} Đ/S`);
        if (includeSa || c.TLN > 0) parts.push(`${c.TLN} TLN`);
        return parts.join(" + ");
    }

    function applyCountsToDom(counts) {
        if (!counts) return;

        // 1. Update Home page subject card mini-tags
        document.querySelectorAll("[data-bank-count]").forEach((el) => {
            const subject = el.getAttribute("data-bank-count");
            const c = counts[subject];
            if (!c) return;
            const hasSa = subject === "toan_ontap" || subject === "vatly_ontap" || subject === "sinhhoc_hk1";
            el.innerHTML = `<i class="fa-solid fa-layer-group"></i> ${formatBankTag(c, hasSa)}`;
        });

        // 2. Update Hub page subtitle summaries
        document.querySelectorAll("[data-bank-summary]").forEach((el) => {
            const subject = el.getAttribute("data-bank-summary");
            const c = counts[subject];
            if (!c) return;
            const mins = el.getAttribute("data-bank-minutes") || "";
            const hasSa = subject === "toan_ontap" || subject === "vatly_ontap" || subject === "sinhhoc_hk1";
            const prefix = mins ? `${mins} phút • ` : "";
            el.textContent = `${prefix}Ngân hàng ${c.total} câu (${formatBankTag(c, hasSa)})`;
        });

        // 3. Update Admin dashboard grand total
        const grandEl = document.getElementById("meta-questions-total");
        if (grandEl && typeof counts.grandTotal === "number") {
            grandEl.textContent = counts.grandTotal.toLocaleString("vi-VN");
        }
    }

    async function loadLiveCounts() {
        const idSets = {};
        for (const s of BANK_SOURCES) {
            idSets[s.subject] = {
                TN: new Set(),
                DS: new Set(),
                TLN: new Set(),
            };
        }

        const fetches = BANK_SOURCES.map(async (src) => {
            try {
                const res = await fetch(src.url, { cache: "no-cache" });
                if (!res.ok) return;
                const text = await res.text();
                for (const [sec, markers] of Object.entries(src.sections)) {
                    for (const marker of markers) {
                        const arrText = extractBalancedArray(text, marker);
                        const ids = extractIdsFromArray(arrText);
                        ids.forEach((id) => idSets[src.subject][sec].add(id));
                    }
                }
            } catch {}
        });

        const ovPromise = fetch("/api/giftcode/questions/overrides", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null);

        const [, ovData] = await Promise.all([Promise.all(fetches), ovPromise]);

        if (ovData && Array.isArray(ovData.overrides)) {
            for (const ov of ovData.overrides) {
                if (!ov || !ov.subject || !ov.section || !ov.questionId) continue;
                const bucket = idSets[ov.subject];
                if (!bucket || !bucket[ov.section]) continue;
                if (ov.action === "delete") {
                    bucket[ov.section].delete(ov.questionId);
                } else {
                    bucket[ov.section].add(ov.questionId);
                }
            }
        }

        const counts = {};
        let grandTotal = 0;
        for (const s of BANK_SOURCES) {
            const b = idSets[s.subject];
            const TN = b.TN.size;
            const DS = b.DS.size;
            const TLN = b.TLN.size;
            const total = TN + DS + TLN;
            if (total > 0) {
                counts[s.subject] = { TN, DS, TLN, total };
                grandTotal += total;
            }
        }
        counts.grandTotal = grandTotal;

        try {
            if (grandTotal > 0) {
                sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), counts }));
            }
        } catch {}

        applyCountsToDom(counts);
        return counts;
    }

    window.BeosBankCounts = {
        loadLiveCounts,
        applyCountsToDom,
        formatBankTag,
    };

    function boot() {
        try {
            const raw = sessionStorage.getItem(CACHE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.counts && Date.now() - parsed.ts < 5 * 60 * 1000) {
                    applyCountsToDom(parsed.counts);
                }
            }
        } catch {}
        loadLiveCounts();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
        boot();
    }
})();
