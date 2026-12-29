(function () {
    "use strict";

    function normalizeForSubject(subject, section, raw) {
        if (!raw || typeof raw !== "object") return null;
        const usesSrc = subject === "toan_ontap" || subject === "vatly_ontap" || subject === "sinhhoc_hk1";
        const srcText = String(raw.source || raw.src || "").trim();
        const out = {
            id: String(raw.id || "").trim(),
            q: String(raw.q || "")
        };

        const safeImg = (v) => {
            const s = String(v || "").trim();
            return /^(\/(?:public\/)?assets\/|https:\/\/|data:image\/(?:png|jpeg|jpg|webp|gif);base64,)/i.test(s) ? s : "";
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
            if (raw.sol) out.sol = String(raw.sol);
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
        const usesSrc = subject === "toan_ontap" || subject === "vatly_ontap" || subject === "sinhhoc_hk1";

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
                    if (/^(\/(?:public\/)?assets\/|https:\/\/|data:image\/(?:png|jpeg|jpg|webp|gif);base64,)/i.test(s)) {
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

    function fyShuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = a[i];
            a[i] = a[j];
            a[j] = tmp;
        }
        return a;
    }

    const FAIR_V2_PREFIX = "beos_fair_pool_v2:";
    const FAIR_V1_PREFIX = "beos_fair_pool_v1:";
    const AUTH_SESSION_KEY = "beos_auth_session_v1";
    const AUTH_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
    const DEFAULT_COOLDOWN = 5;
    const MAX_RECENT_WINDOW = 5;

    let fairUid = "guest";
    let fairAuthResolved = false;
    let fairSubject = "";
    let fairAdapter = null;
    let fairInitialLoadSucceeded = false;
    let fairPoolsCache = {}; // poolKey -> sanitized v2 state (current user & subject)
    let fairDirtyPools = {}; // poolKey -> sanitized v2 state
    let fairSessionPicks = {}; // poolKey -> { batches: string[][], uid: string, wasGuest: boolean }
    let fairFlushTimer = null;
    let fairFlushInFlight = false;
    let fairFlushPromise = null;
    let fairFlushQueued = false;
    let fairReadyDone = false;
    let fairReadyResolvers = [];

    function readAuthHintUid() {
        try {
            const raw = localStorage.getItem(AUTH_SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed.uid === "string" && parsed.uid && Number.isFinite(parsed.loginAt)) {
                if ((Date.now() - parsed.loginAt) < AUTH_SESSION_TTL_MS) {
                    return parsed.uid;
                }
            }
        } catch {}
        return null;
    }

    function activeCacheUid() {
        if (fairUid && fairUid !== "guest") return fairUid;
        if (!fairAuthResolved) {
            const hint = readAuthHintUid();
            if (hint) return hint;
        }
        return "guest";
    }

    function fairV2Key(poolKey, uidOverride) {
        return `${FAIR_V2_PREFIX}${uidOverride || activeCacheUid()}:${poolKey}`;
    }

    function fairV1Key(poolKey, uidOverride) {
        return `${FAIR_V1_PREFIX}${uidOverride || activeCacheUid()}:${poolKey}`;
    }

    function uniqueCleanIds(arr) {
        const out = [];
        const seen = new Set();
        if (!Array.isArray(arr)) return out;
        for (let i = 0; i < arr.length; i++) {
            const id = String(arr[i] ?? "").trim();
            if (!id || seen.has(id)) continue;
            seen.add(id);
            out.push(id);
        }
        return out;
    }

    function normalizeRecent(arr, maxExamNo) {
        if (!Array.isArray(arr)) return [];
        const byExam = new Map();
        for (let i = 0; i < arr.length; i++) {
            const entry = arr[i];
            if (!entry || typeof entry !== "object") continue;
            const e = Number(entry.e);
            if (!Number.isFinite(e) || e <= 0) continue;
            const clamped = maxExamNo > 0 ? Math.min(Math.floor(e), maxExamNo) : Math.floor(e);
            const ids = uniqueCleanIds(entry.ids);
            if (!ids.length) continue;
            if (!byExam.has(clamped)) byExam.set(clamped, new Set());
            const set = byExam.get(clamped);
            ids.forEach((id) => set.add(id));
        }
        return Array.from(byExam.entries())
            .sort((a, b) => a[0] - b[0])
            .slice(-MAX_RECENT_WINDOW)
            .map(([e, set]) => ({ e, ids: Array.from(set) }));
    }

    function migrateV1ToV2(raw) {
        if (!raw || typeof raw !== "object") {
            return { v: 2, examNo: 0, cycleNo: 0, cycleUsed: [], recent: [] };
        }
        const examNo = Number.isFinite(Number(raw.examNo)) ? Math.max(0, Math.floor(Number(raw.examNo))) : 0;
        const stats = raw.stats && typeof raw.stats === "object" ? raw.stats : {};
        const byExam = new Map();
        const counts = [];
        const validPairs = [];
        for (const id in stats) {
            const rec = stats[id];
            if (!rec || typeof rec !== "object") continue;
            const cleanId = String(id || "").trim();
            if (!cleanId) continue;
            const c = Math.max(0, Math.floor(Number(rec.c) || 0));
            const l = examNo > 0 ? Math.min(examNo, Math.max(0, Math.floor(Number(rec.l) || 0))) : Math.max(0, Math.floor(Number(rec.l) || 0));
            if (c <= 0 && l <= 0) continue;
            counts.push(c);
            validPairs.push([cleanId, c, l]);
            if (l > 0) {
                if (!byExam.has(l)) byExam.set(l, []);
                byExam.get(l).push(cleanId);
            }
        }
        const recent = Array.from(byExam.entries())
            .sort((a, b) => a[0] - b[0])
            .slice(-MAX_RECENT_WINDOW)
            .map(([e, ids]) => ({ e, ids: uniqueCleanIds(ids) }));

        if (!validPairs.length) {
            return { v: 2, examNo, cycleNo: examNo > 0 ? 1 : 0, cycleUsed: [], recent };
        }
        const maxC = Math.max(...counts);
        // Any question seen at maxC is already used in the current pass; questions with fewer appearances remain eligible first.
        const cycleUsed = validPairs.filter(([, c]) => c >= maxC).map(([id]) => id);
        return {
            v: 2,
            examNo,
            cycleNo: Math.max(1, maxC),
            cycleUsed: uniqueCleanIds(cycleUsed),
            recent
        };
    }

    function sanitizeFairState(raw) {
        if (!raw || typeof raw !== "object") {
            return { v: 2, examNo: 0, cycleNo: 0, cycleUsed: [], recent: [] };
        }
        if (Number(raw.v) !== 2) {
            return migrateV1ToV2(raw);
        }
        const examNo = Number.isFinite(Number(raw.examNo)) ? Math.max(0, Math.floor(Number(raw.examNo))) : 0;
        const cycleNo = Number.isFinite(Number(raw.cycleNo)) ? Math.max(0, Math.floor(Number(raw.cycleNo))) : (examNo > 0 ? 1 : 0);
        const cycleUsed = uniqueCleanIds(raw.cycleUsed);
        const recent = normalizeRecent(raw.recent, examNo);
        return { v: 2, examNo, cycleNo, cycleUsed, recent };
    }

    function toFirestoreState(state) {
        const s = sanitizeFairState(state);
        return {
            v: 2,
            examNo: s.examNo,
            cycleNo: s.cycleNo,
            cycleUsed: s.cycleUsed.slice(),
            recent: s.recent.map((r) => ({ e: r.e, ids: r.ids.slice() }))
        };
    }

    function readFairState(poolKey, uidOverride) {
        const uid = uidOverride || activeCacheUid();
        try {
            const rawV2 = localStorage.getItem(fairV2Key(poolKey, uid));
            if (rawV2) {
                return sanitizeFairState(JSON.parse(rawV2));
            }
            const rawV1 = localStorage.getItem(fairV1Key(poolKey, uid));
            if (rawV1) {
                const migrated = migrateV1ToV2(JSON.parse(rawV1));
                writeFairState(poolKey, migrated, uid);
                return migrated;
            }
        } catch {}
        return { v: 2, examNo: 0, cycleNo: 0, cycleUsed: [], recent: [] };
    }

    function writeFairState(poolKey, state, uidOverride) {
        const uid = uidOverride || activeCacheUid();
        const clean = toFirestoreState(state);
        try {
            localStorage.setItem(fairV2Key(poolKey, uid), JSON.stringify(clean));
        } catch {}
        if (uid === activeCacheUid() && subjectMatchesPool(fairSubject, poolKey)) {
            fairPoolsCache[poolKey] = clean;
        }
        return clean;
    }

    function mergeFairStates(aRaw, bRaw) {
        const a = sanitizeFairState(aRaw);
        const b = sanitizeFairState(bRaw);
        const examNo = Math.max(a.examNo, b.examNo);

        // Merge recent sliding windows by exam number (union IDs if same examNo), keeping latest MAX_RECENT_WINDOW exams
        const recentMap = new Map();
        const addRecent = (list) => {
            list.forEach((entry) => {
                if (!entry || !Array.isArray(entry.ids) || !entry.ids.length) return;
                if (!recentMap.has(entry.e)) recentMap.set(entry.e, new Set());
                const s = recentMap.get(entry.e);
                entry.ids.forEach((id) => s.add(id));
            });
        };
        addRecent(a.recent);
        addRecent(b.recent);
        const recent = Array.from(recentMap.entries())
            .sort((x, y) => x[0] - y[0])
            .slice(-MAX_RECENT_WINDOW)
            .map(([e, set]) => ({ e, ids: Array.from(set) }));

        let cycleNo = 0;
        let cycleUsed = [];
        if (a.cycleNo > b.cycleNo) {
            cycleNo = a.cycleNo;
            cycleUsed = a.cycleUsed.slice();
        } else if (b.cycleNo > a.cycleNo) {
            cycleNo = b.cycleNo;
            cycleUsed = b.cycleUsed.slice();
        } else {
            cycleNo = a.cycleNo;
            cycleUsed = uniqueCleanIds(a.cycleUsed.concat(b.cycleUsed));
        }

        return { v: 2, examNo, cycleNo, cycleUsed, recent };
    }

    function fairStatesEqual(aRaw, bRaw) {
        const a = sanitizeFairState(aRaw);
        const b = sanitizeFairState(bRaw);
        if (a.v !== b.v || a.examNo !== b.examNo || a.cycleNo !== b.cycleNo) return false;
        if (a.cycleUsed.length !== b.cycleUsed.length) return false;
        const setA = new Set(a.cycleUsed);
        for (let i = 0; i < b.cycleUsed.length; i++) {
            if (!setA.has(b.cycleUsed[i])) return false;
        }
        if (a.recent.length !== b.recent.length) return false;
        for (let i = 0; i < a.recent.length; i++) {
            const ra = a.recent[i];
            const rb = b.recent[i];
            if (ra.e !== rb.e || ra.ids.length !== rb.ids.length) return false;
            const s = new Set(ra.ids);
            for (let j = 0; j < rb.ids.length; j++) {
                if (!s.has(rb.ids[j])) return false;
            }
        }
        return true;
    }

    function listLocalFairPoolKeys(uid) {
        const keys = new Set();
        const prefixes = [`${FAIR_V2_PREFIX}${uid}:`, `${FAIR_V1_PREFIX}${uid}:`];
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (!k) continue;
                for (let p = 0; p < prefixes.length; p++) {
                    if (k.startsWith(prefixes[p])) {
                        keys.add(k.slice(prefixes[p].length));
                    }
                }
            }
        } catch {}
        return Array.from(keys);
    }

    function subjectMatchesPool(subject, poolKey) {
        if (!subject) return true;
        const p = String(poolKey || "");
        if (subject === "lichsu_hk1") return p.startsWith("lichsu_");
        if (subject === "tinhoc_hk1") return p.startsWith("tinhoc_");
        if (subject === "toan_ontap") return p.startsWith("toan_");
        if (subject === "vatly_ontap") return p.startsWith("vatly_");
        if (subject === "sinhhoc_hk1") return p.startsWith("sinhhoc_");
        if (subject === "tienganh_hk1") return p.startsWith("tienganh_");
        return true;
    }

    function resolveFairReadyOnce() {
        if (fairReadyDone) return;
        fairReadyDone = true;
        const list = fairReadyResolvers.splice(0, fairReadyResolvers.length);
        list.forEach((fn) => fn());
    }

    function flushFairDirty(adapterOverride, uidOverride) {
        if (fairFlushTimer) {
            clearTimeout(fairFlushTimer);
            fairFlushTimer = null;
        }
        const useAdapter = adapterOverride || fairAdapter;
        const useUid = uidOverride || fairUid;
        if (!useAdapter || typeof useAdapter.save !== "function" || !useUid || useUid === "guest") {
            return Promise.resolve(false);
        }
        const dirtyKeys = Object.keys(fairDirtyPools);
        if (!dirtyKeys.length) return Promise.resolve(true);

        if (fairFlushInFlight && !adapterOverride) {
            fairFlushQueued = true;
            return fairFlushPromise || Promise.resolve(false);
        }

        const replaceFields = !adapterOverride && fairInitialLoadSucceeded;
        const sentDirty = {};
        dirtyKeys.forEach((k) => { sentDirty[k] = toFirestoreState(fairDirtyPools[k]); });
        fairDirtyPools = {};

        fairFlushInFlight = true;
        const p = Promise.resolve(useAdapter.save(sentDirty, { replace: replaceFields, dirtyKeys: dirtyKeys.slice() }))
            .then(() => {
                fairFlushInFlight = false;
                fairFlushPromise = null;
                if (fairFlushQueued) {
                    fairFlushQueued = false;
                    return flushFairDirty();
                }
                return true;
            })
            .catch(() => {
                fairFlushInFlight = false;
                fairFlushPromise = null;
                // Re-queue unsynced keys so the next flush or login retries without losing progress
                Object.keys(sentDirty).forEach((k) => {
                    fairDirtyPools[k] = fairDirtyPools[k]
                        ? mergeFairStates(sentDirty[k], fairDirtyPools[k])
                        : sentDirty[k];
                });
                return false;
            });
        if (!adapterOverride) fairFlushPromise = p;
        return p;
    }

    function scheduleFairFlush(poolKey, state, immediate) {
        const clean = toFirestoreState(state);
        fairPoolsCache[poolKey] = clean;
        if (fairUid === "guest") return;
        fairDirtyPools[poolKey] = clean;
        if (!fairAdapter || typeof fairAdapter.save !== "function") return;
        if (immediate) {
            flushFairDirty();
            return;
        }
        if (fairFlushTimer) clearTimeout(fairFlushTimer);
        fairFlushTimer = setTimeout(() => flushFairDirty(), 0);
    }

    window.addEventListener("pagehide", () => { flushFairDirty(); });
    window.addEventListener("beforeunload", () => { flushFairDirty(); });
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) flushFairDirty();
    });

    window.BEOS_WAIT_FAIR_SYNC = function (timeoutMs) {
        if (fairReadyDone) return Promise.resolve();
        const ms = Number.isFinite(Number(timeoutMs)) ? Number(timeoutMs) : 6000;
        return new Promise((resolve) => {
            let settled = false;
            const done = () => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                resolve();
            };
            const timer = setTimeout(done, ms);
            fairReadyResolvers.push(done);
        });
    };

    function applyPickedIdsToState(state, ids, windowSize) {
        const cleanIds = uniqueCleanIds(ids);
        const cur = sanitizeFairState(state);
        if (!cleanIds.length) return cur;
        const nextExam = cur.examNo + 1;
        const nextCycleNo = Math.max(1, cur.cycleNo || 1);
        const nextCycleUsed = uniqueCleanIds(cur.cycleUsed.concat(cleanIds));
        const nextRecent = cur.recent
            .concat([{ e: nextExam, ids: cleanIds }])
            .sort((a, b) => a.e - b.e)
            .slice(-Math.max(MAX_RECENT_WINDOW, windowSize || DEFAULT_COOLDOWN));
        return {
            v: 2,
            examNo: nextExam,
            cycleNo: nextCycleNo,
            cycleUsed: nextCycleUsed,
            recent: nextRecent
        };
    }

    function recordSessionPick(poolKey, ids, uid, wasGuest) {
        const clean = uniqueCleanIds(ids);
        if (!clean.length) return;
        if (wasGuest && fairSessionPicks[poolKey] && fairSessionPicks[poolKey].wasGuest) {
            fairSessionPicks[poolKey].batches.push(clean);
            fairSessionPicks[poolKey].uid = uid;
        } else {
            fairSessionPicks[poolKey] = { batches: [clean], uid, wasGuest: !!wasGuest };
        }
    }

    function batchesMatchRecentTail(recent, batches) {
        if (!batches.length) return true;
        if (recent.length < batches.length) return false;
        const start = recent.length - batches.length;
        for (let i = 0; i < batches.length; i++) {
            const r = recent[start + i];
            const b = batches[i];
            if (!r || !Array.isArray(r.ids) || r.ids.length !== b.length) return false;
            const s = new Set(r.ids);
            if (!b.every((id) => s.has(id))) return false;
        }
        return true;
    }

    window.BEOS_SET_FAIR_USER = async function (subject, uid, adapter) {
        fairSubject = String(subject || "");
        fairAuthResolved = true;
        const nextUid = uid ? String(uid) : "guest";

        if (nextUid === "guest") {
            // Await any in-flight flush and flush any pending dirty writes BEFORE clearing adapter
            if (fairFlushPromise) {
                try { await fairFlushPromise; } catch {}
            }
            if (fairUid !== "guest" && fairAdapter && Object.keys(fairDirtyPools).length > 0) {
                try {
                    await flushFairDirty(fairAdapter, fairUid);
                } catch {}
            }
            fairUid = "guest";
            fairAdapter = null;
            fairInitialLoadSucceeded = false;
            fairPoolsCache = {};
            fairDirtyPools = {};
            fairSessionPicks = {};
            resolveFairReadyOnce();
            return;
        }

        if (fairUid !== nextUid) {
            fairUid = nextUid;
            fairInitialLoadSucceeded = false;
            fairPoolsCache = {};
            fairDirtyPools = {};
        }
        fairAdapter = adapter || null;

        if (!fairAdapter || typeof fairAdapter.load !== "function") {
            resolveFairReadyOnce();
            return;
        }

        try {
            const remoteDoc = await fairAdapter.load();
            fairInitialLoadSucceeded = true;
            const remotePools = remoteDoc && remoteDoc.pools && typeof remoteDoc.pools === "object" ? remoteDoc.pools : {};
            const localKeys = listLocalFairPoolKeys(fairUid).filter((k) => subjectMatchesPool(fairSubject, k));
            const pendingGuestKeys = Object.keys(fairSessionPicks).filter(
                (k) => fairSessionPicks[k].wasGuest && subjectMatchesPool(fairSubject, k)
            );
            const allKeys = new Set([
                ...Object.keys(remotePools).filter((k) => subjectMatchesPool(fairSubject, k)),
                ...Object.keys(fairDirtyPools).filter((k) => subjectMatchesPool(fairSubject, k)),
                ...localKeys,
                ...pendingGuestKeys
            ]);
            let needPush = false;

            allKeys.forEach((poolKey) => {
                const rawRemote = remotePools[poolKey];
                const remoteIsLegacy = rawRemote && Number(rawRemote.v) !== 2;
                const remote = rawRemote ? sanitizeFairState(rawRemote) : null;
                const local = readFairState(poolKey, fairUid);
                let merged = remote ? mergeFairStates(remote, local) : sanitizeFairState(local);

                // If exam(s) were generated while Auth was still resolving as "guest",
                // fold those picked batches into the user's account pool so they never repeat next time.
                const pending = fairSessionPicks[poolKey];
                if (pending && pending.wasGuest && Array.isArray(pending.batches) && pending.batches.length) {
                    if (!batchesMatchRecentTail(merged.recent, pending.batches)) {
                        pending.batches.forEach((batch) => {
                            const lastEntry = merged.recent[merged.recent.length - 1];
                            const sameAsLast = lastEntry &&
                                lastEntry.ids.length === batch.length &&
                                batch.every((id) => lastEntry.ids.includes(id));
                            if (!sameAsLast) {
                                merged = applyPickedIdsToState(merged, batch, DEFAULT_COOLDOWN);
                            }
                        });
                    }
                    fairSessionPicks[poolKey] = { batches: pending.batches, uid: fairUid, wasGuest: false };
                }

                writeFairState(poolKey, merged, fairUid);

                if (merged.examNo > 0 && (!remote || remoteIsLegacy || !fairStatesEqual(merged, remote))) {
                    fairDirtyPools[poolKey] = merged;
                    needPush = true;
                } else {
                    delete fairDirtyPools[poolKey];
                }
            });

            if (needPush || Object.keys(fairDirtyPools).length > 0) {
                flushFairDirty();
            }
        } catch {
            // Keep working from per-account localStorage cache when offline; next online load merges cleanly
        } finally {
            resolveFairReadyOnce();
        }
    };

    window.BEOS_FLUSH_FAIR_SYNC = () => flushFairDirty();

    /**
     * Records currently displayed exam question IDs if this pool has no history yet
     * (e.g. an exam restored from localStorage before anti-repeat tracking existed).
     */
    window.BEOS_ENSURE_FAIR_SEED = function (poolKey, ids) {
        const cleanIds = uniqueCleanIds(ids);
        if (!cleanIds.length) return;
        const uid = activeCacheUid();
        const cur = readFairState(poolKey, uid);
        if (cur.examNo > 0) return;
        const nextState = applyPickedIdsToState(cur, cleanIds, DEFAULT_COOLDOWN);
        writeFairState(poolKey, nextState, uid);
        recordSessionPick(poolKey, cleanIds, uid, fairUid === "guest");
        scheduleFairFlush(poolKey, nextState, true);
    };

    /**
     * Picks `count` questions from `bank` with:
     * 1) Guaranteed full-bank cycle coverage: EVERY question in `bank` appears before the next cycle starts.
     * 2) Strict no-repeat across the last `cooldown` consecutive exams (default 5) whenever mathematically possible
     *    (even across cycle boundaries).
     * 3) Stored per account in Firestore (users/{uid}/progress/fair_pools_<subject>) + per-UID localStorage cache,
     *    so closing tabs or logging out NEVER resets progress.
     */
    window.BEOS_PICK_FAIR = function (poolKey, bank, count, options) {
        if (!Array.isArray(bank) || !bank.length || count <= 0) return [];
        const take = Math.min(count, bank.length);
        const cooldown = Math.max(
            0,
            Number.isInteger(Number(options && options.cooldown)) ? Number(options.cooldown) : DEFAULT_COOLDOWN
        );
        const windowKeep = Math.max(MAX_RECENT_WINDOW, cooldown);

        const uid = activeCacheUid();
        const validItems = bank.map((item, idx) => ({
            item,
            id: String((item && item.id) || `idx_${idx}`)
        }));
        const itemById = new Map();
        const validIdSet = new Set();
        validItems.forEach((entry) => {
            if (!itemById.has(entry.id)) {
                itemById.set(entry.id, entry.item);
                validIdSet.add(entry.id);
            }
        });
        const allValidIds = Array.from(validIdSet);

        const state = readFairState(poolKey, uid);
        const nextExam = state.examNo + 1;

        // Build sliding-window recent lookup (exact exam number each ID last appeared in within the last `cooldown` exams)
        const recentSlice = cooldown > 0 ? state.recent.slice(-cooldown) : [];
        const recentLastSeen = new Map();
        recentSlice.forEach((entry) => {
            if (!entry || !Array.isArray(entry.ids)) return;
            entry.ids.forEach((id) => {
                if (!validIdSet.has(id)) return;
                const prev = recentLastSeen.get(id) || 0;
                if (entry.e > prev) recentLastSeen.set(id, entry.e);
            });
        });

        let cycleNo = Math.max(1, state.cycleNo || 1);
        let cycleUsedSet = new Set(state.cycleUsed.filter((id) => validIdSet.has(id)));
        const chosenIds = [];
        const chosenSet = new Set();

        const addChosen = (id) => {
            if (chosenIds.length >= take || chosenSet.has(id)) return false;
            chosenSet.add(id);
            chosenIds.push(id);
            return true;
        };

        // Remaining unasked questions in the current cycle (includes any newly added questions automatically)
        let remaining = fyShuffle(allValidIds.filter((id) => !cycleUsedSet.has(id)));

        // If every question in the bank was already covered in the current cycle, advance to the next cycle
        if (remaining.length === 0) {
            cycleNo += 1;
            cycleUsedSet = new Set();
            remaining = fyShuffle(allValidIds);
        }

        // Phase 1: Finish the current cycle using items NOT seen in the last `cooldown` exams
        const remEligible = remaining.filter((id) => !recentLastSeen.has(id));
        remEligible.forEach((id) => {
            if (addChosen(id)) cycleUsedSet.add(id);
        });

        // Phase 2: Still short of `take`? Finish ALL remaining unasked items from the current cycle
        // (guarantees 100% bank coverage even on tiny pools where bank.length < (cooldown + 1) * take)
        if (chosenIds.length < take) {
            const remBlocked = remaining
                .filter((id) => !chosenSet.has(id))
                .sort((a, b) => (recentLastSeen.get(a) || 0) - (recentLastSeen.get(b) || 0));
            remBlocked.forEach((id) => {
                if (addChosen(id)) cycleUsedSet.add(id);
            });
        }

        // Phase 3: Current cycle is now 100% complete and we still need more items to reach `take`.
        // Roll over to a brand new cycle and pick items NOT seen in the last `cooldown` exams first.
        if (chosenIds.length < take) {
            cycleNo += 1;
            cycleUsedSet = new Set();
            const freshPool = fyShuffle(allValidIds.filter((id) => !chosenSet.has(id)));
            const freshEligible = freshPool.filter((id) => !recentLastSeen.has(id));
            freshEligible.forEach((id) => {
                if (addChosen(id)) cycleUsedSet.add(id);
            });

            // Phase 4 (tiny-pool fallback only): pick oldest-seen items first (furthest back in window)
            if (chosenIds.length < take) {
                const freshBlocked = freshPool
                    .filter((id) => !chosenSet.has(id))
                    .sort((a, b) => (recentLastSeen.get(a) || 0) - (recentLastSeen.get(b) || 0));
                freshBlocked.forEach((id) => {
                    if (addChosen(id)) cycleUsedSet.add(id);
                });
            }
        }

        const nextRecent = state.recent
            .concat([{ e: nextExam, ids: chosenIds.slice() }])
            .sort((a, b) => a.e - b.e)
            .slice(-windowKeep);

        const nextState = {
            v: 2,
            examNo: nextExam,
            cycleNo,
            cycleUsed: Array.from(cycleUsedSet),
            recent: nextRecent
        };

        writeFairState(poolKey, nextState, uid);
        recordSessionPick(poolKey, chosenIds, uid, fairUid === "guest");
        scheduleFairFlush(poolKey, nextState, true);

        return fyShuffle(chosenIds.map((id) => itemById.get(id)));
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
