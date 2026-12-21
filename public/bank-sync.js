(function () {
    "use strict";

    function normalizeForSubject(subject, section, raw) {
        if (!raw || typeof raw !== "object") return null;
        const usesSrc = subject === "toan_ontap" || subject === "vatly_ontap";
        const srcText = String(raw.source || raw.src || "").trim();
        const out = {
            id: String(raw.id || "").trim(),
            q: String(raw.q || "")
        };

        const safeImg = (v) => {
            const s = String(v || "").trim();
            return /^(\/assets\/|https:\/\/|data:image\/(?:png|jpeg|jpg|webp|gif);base64,)/i.test(s) ? s : "";
        };
        const escAttr = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

        if (usesSrc) {
            out.src = srcText;
            if (subject === "toan_ontap") out.ch = Number(raw.ch) === 2 ? 2 : 1;
            if (subject === "vatly_ontap" && raw.topic) out.topic = String(raw.topic);
            if (raw.diagram) out.diagram = String(raw.diagram);
            else if (safeImg(raw.image)) {
                out.diagram = `<img src="${escAttr(safeImg(raw.image))}" alt="Hình minh hoạ" style="max-width:100%;height:auto;display:block;margin:8px auto;border-radius:10px;background:#fff;">`;
            } else if (raw.image === null && raw.diagram === null) {
                out.diagram = null;
            }
            if (raw.sol) out.sol = String(raw.sol);
        } else {
            if (srcText) out.source = srcText;
            if (raw.image === null) out.image = null;
            else if (safeImg(raw.image)) out.image = safeImg(raw.image);
        }

        if (section === "TN") {
            out.options = Array.isArray(raw.options) ? raw.options.map((x) => String(x ?? "")) : ["", "", "", ""];
            out.answer = Number.isInteger(Number(raw.answer)) ? Number(raw.answer) : 0;
            if (usesSrc) out.cols2 = Boolean(raw.cols2);
        } else if (section === "DS") {
            const st = Array.isArray(raw.items) ? raw.items : Array.isArray(raw.statements) ? raw.statements : [];
            const mapped = st.map((x) => String(x ?? ""));
            if (usesSrc) out.statements = mapped;
            else out.items = mapped;
            out.answers = Array.isArray(raw.answers) ? raw.answers.map((x) => Boolean(x)) : [false, false, false, false];
        } else if (section === "TLN") {
            out.answer = raw.answer !== undefined && raw.answer !== null ? raw.answer : "";
            out.displayAnswer = String(raw.displayAnswer ?? raw.answer ?? "");
        }

        return out;
    }

    function applyToBuckets(subject, buckets, overrides) {
        if (!Array.isArray(overrides) || !overrides.length) return new Map();
        const map = new Map();

        overrides.forEach((ov) => {
            if (!ov || ov.subject !== subject) return;
            const section = String(ov.section || "").toUpperCase();
            const qid = String(ov.questionId || "");
            const arrs = buckets[section];
            if (!qid || !Array.isArray(arrs) || !arrs.length) return;

            map.set(qid, ov);

            if (ov.action === "delete") {
                arrs.forEach((arr) => {
                    if (!Array.isArray(arr)) return;
                    const idx = arr.findIndex((item) => item && String(item.id) === qid);
                    if (idx !== -1) arr.splice(idx, 1);
                });
                return;
            }

            if (ov.action === "upsert" && ov.data) {
                const normalized = normalizeForSubject(subject, section, { ...ov.data, id: qid });
                if (!normalized) return;

                let updated = false;
                arrs.forEach((arr) => {
                    if (!Array.isArray(arr)) return;
                    const idx = arr.findIndex((item) => item && String(item.id) === qid);
                    if (idx !== -1) {
                        arr[idx] = Object.assign({}, arr[idx], normalized);
                        updated = true;
                    }
                });

                if (!updated) {
                    const targetIdx = subject === "toan_ontap" && Number(normalized.ch) === 2 && arrs.length > 1 ? 1 : 0;
                    if (Array.isArray(arrs[targetIdx])) {
                        arrs[targetIdx].push(normalized);
                    }
                }
            }
        });

        return map;
    }

    function patchActiveList(subject, section, list, overrideMap) {
        if (!Array.isArray(list) || !overrideMap || !overrideMap.size) return false;
        let changed = false;
        const usesSrc = subject === "toan_ontap" || subject === "vatly_ontap";

        list.forEach((item) => {
            if (!item || !item.id) return;
            const ov = overrideMap.get(String(item.id));
            if (!ov || ov.action !== "upsert" || !ov.data) return;
            const d = ov.data;

            if (typeof d.q === "string" && d.q !== item.q) {
                item.q = d.q;
                changed = true;
            }
            const nextSrc = String(d.source || d.src || "").trim();
            if (usesSrc && nextSrc && item.src !== nextSrc) {
                item.src = nextSrc;
                changed = true;
            } else if (!usesSrc && nextSrc && item.source !== nextSrc) {
                item.source = nextSrc;
                changed = true;
            }

            if (section === "DS" && Array.isArray(d.answers) && d.answers.length === 4) {
                item.answers = d.answers.map(Boolean);
                const st = Array.isArray(d.items) ? d.items : Array.isArray(d.statements) ? d.statements : null;
                if (st && st.length === 4) {
                    if (usesSrc) item.statements = st.map(String);
                    else item.items = st.map(String);
                }
                changed = true;
            } else if (section === "TLN") {
                if (d.answer !== undefined) item.answer = d.answer;
                if (d.displayAnswer !== undefined) item.displayAnswer = String(d.displayAnswer);
                changed = true;
            } else if (section === "TN" && Array.isArray(d.options) && d.options.length === 4) {
                const newOpts = d.options.map(String);
                const newAns = Number(d.answer) || 0;
                const newCorrectText = String(newOpts[newAns] ?? "");
                const sameSet =
                    Array.isArray(item.options) &&
                    item.options.length === 4 &&
                    item.options.slice().map(String).sort().join("\0") === newOpts.slice().sort().join("\0");

                if (sameSet) {
                    const matchedIdx = item.options.findIndex((o) => String(o) === newCorrectText);
                    if (matchedIdx !== -1 && matchedIdx !== item.answer) {
                        item.answer = matchedIdx;
                        changed = true;
                    }
                } else {
                    item.options = newOpts;
                    item.answer = newAns;
                    changed = true;
                }
            }
            if (typeof d.sol === "string") {
                item.sol = d.sol;
            }
            if (typeof d.image === "string" || d.image === null) {
                if (usesSrc) {
                    const s = String(d.image || "").trim();
                    if (/^(\/assets\/|https:\/\/|data:image\/(?:png|jpeg|jpg|webp|gif);base64,)/i.test(s)) {
                        const esc = s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
                        item.diagram = `<img src="${esc}" alt="Hình minh hoạ" style="max-width:100%;height:auto;display:block;margin:8px auto;border-radius:10px;background:#fff;">`;
                    } else if (!d.diagram) {
                        item.diagram = null;
                    }
                } else {
                    item.image = d.image;
                }
                changed = true;
            }
            if (typeof d.diagram === "string" || d.diagram === null) {
                item.diagram = d.diagram;
            }
        });

        return changed;
    }

    window.BEOS_APPLY_QUESTION_OVERRIDES = async function (subject, buckets, options) {
        const controller = typeof AbortController === "function" ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), 2200) : null;
        try {
            const res = await fetch(`/api/giftcode/questions/overrides?subject=${encodeURIComponent(subject)}`, {
                cache: "no-store",
                signal: controller ? controller.signal : undefined
            });
            if (!res.ok) return false;
            const data = await res.json().catch(() => null);
            if (!data || !data.ok || !Array.isArray(data.overrides) || !data.overrides.length) {
                return false;
            }
            const ovMap = applyToBuckets(subject, buckets, data.overrides);
            if (options && typeof options.onApplied === "function") {
                options.onApplied(ovMap);
            }
            return ovMap;
        } catch {
            return false;
        } finally {
            if (timer) clearTimeout(timer);
        }
    };

    window.BEOS_PATCH_CURRENT_EXAM = function (subject, lists, overrideMap) {
        if (!overrideMap || !overrideMap.size || !lists) return false;
        let any = false;
        if (patchActiveList(subject, "TN", lists.TN, overrideMap)) any = true;
        if (patchActiveList(subject, "DS", lists.DS, overrideMap)) any = true;
        if (patchActiveList(subject, "TLN", lists.TLN, overrideMap)) any = true;
        return any;
    };
})();
