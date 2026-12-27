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

    let fairUid = "guest";
    let fairSubject = "";
    let fairAdapter = null;
    let fairLoadedPools = new Set();
    let fairDirtyPools = {}; // poolKey -> { examNo, stats }
    let fairFlushTimer = null;
    let fairReadyDone = false;
    let fairReadyResolvers = [];

    function fairStorageKey(poolKey) {
        return `beos_fair_pool_v1:${fairUid}:${poolKey}`;
    }

    function readFairState(poolKey) {
        try {
            const raw = localStorage.getItem(fairStorageKey(poolKey));
            if (!raw) return { examNo: 0, stats: {} };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== "object") return { examNo: 0, stats: {} };
            return {
                examNo: Number.isInteger(Number(parsed.examNo)) ? Math.max(0, Number(parsed.examNo)) : 0,
                stats: parsed.stats && typeof parsed.stats === "object" ? parsed.stats : {}
            };
        } catch {
            return { examNo: 0, stats: {} };
        }
    }

    function writeFairState(poolKey, state) {
        try {
            localStorage.setItem(fairStorageKey(poolKey), JSON.stringify(state));
        } catch {}
    }

    function totalAppearances(st) {
        if (!st || !st.stats) return 0;
        let sum = 0;
        for (const k in st.stats) {
            sum += Math.max(0, Number(st.stats[k] && st.stats[k].c) || 0);
        }
        return sum;
    }

    function resolveFairReadyOnce() {
        if (fairReadyDone) return;
        fairReadyDone = true;
        const list = fairReadyResolvers.splice(0, fairReadyResolvers.length);
        list.forEach((fn) => fn());
    }

    function flushFairDirty() {
        if (fairFlushTimer) {
            clearTimeout(fairFlushTimer);
            fairFlushTimer = null;
        }
        if (!fairAdapter || typeof fairAdapter.save !== "function" || fairUid === "guest") return;
        const keys = Object.keys(fairDirtyPools);
        if (!keys.length) return;
        const payload = {};
        keys.forEach((k) => { payload[k] = fairDirtyPools[k]; });
        fairDirtyPools = {};
        Promise.resolve(fairAdapter.save(payload)).catch(() => {
            // Re-queue failed keys silently so next flush can retry
            Object.keys(payload).forEach((k) => {
                if (!fairDirtyPools[k]) fairDirtyPools[k] = payload[k];
            });
        });
    }

    function scheduleFairFlush(poolKey, state) {
        if (fairUid === "guest") return;
        fairDirtyPools[poolKey] = state;
        if (!fairAdapter || typeof fairAdapter.save !== "function") return;
        if (fairFlushTimer) clearTimeout(fairFlushTimer);
        fairFlushTimer = setTimeout(flushFairDirty, 250);
    }

    window.addEventListener("pagehide", flushFairDirty);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) flushFairDirty();
    });

    window.BEOS_WAIT_FAIR_SYNC = function (timeoutMs) {
        if (fairReadyDone) return Promise.resolve();
        const ms = Number.isFinite(Number(timeoutMs)) ? Number(timeoutMs) : 2500;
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

    window.BEOS_SET_FAIR_USER = async function (subject, uid, adapter) {
        fairSubject = String(subject || "");
        const nextUid = uid ? String(uid) : "guest";

        if (nextUid === "guest") {
            fairUid = "guest";
            fairAdapter = null;
            fairDirtyPools = {};
            fairLoadedPools.clear();
            resolveFairReadyOnce();
            return;
        }

        if (fairUid !== nextUid) {
            fairUid = nextUid;
            fairDirtyPools = {};
            fairLoadedPools.clear();
        }
        fairAdapter = adapter || null;

        if (!fairAdapter || typeof fairAdapter.load !== "function") {
            resolveFairReadyOnce();
            return;
        }

        try {
            const remoteDoc = await fairAdapter.load();
            const remotePools = remoteDoc && remoteDoc.pools && typeof remoteDoc.pools === "object" ? remoteDoc.pools : {};
            const allKeys = new Set([...Object.keys(remotePools), ...Object.keys(fairDirtyPools)]);
            let needPush = false;

            allKeys.forEach((poolKey) => {
                const remote = remotePools[poolKey] && typeof remotePools[poolKey] === "object"
                    ? {
                        examNo: Math.max(0, Number(remotePools[poolKey].examNo) || 0),
                        stats: remotePools[poolKey].stats && typeof remotePools[poolKey].stats === "object" ? remotePools[poolKey].stats : {}
                    }
                    : null;
                const local = readFairState(poolKey);
                fairLoadedPools.add(poolKey);

                if (remote && remote.examNo > local.examNo) {
                    writeFairState(poolKey, remote);
                    delete fairDirtyPools[poolKey];
                } else if (local.examNo > 0 && (!remote || local.examNo > remote.examNo || totalAppearances(local) > totalAppearances(remote))) {
                    fairDirtyPools[poolKey] = local;
                    needPush = true;
                } else if (remote && local.examNo === remote.examNo && totalAppearances(remote) >= totalAppearances(local)) {
                    writeFairState(poolKey, remote);
                }
            });

            if (needPush || Object.keys(fairDirtyPools).length > 0) {
                flushFairDirty();
            }
        } catch {
            // Fall back cleanly to local per-user cache when offline
        } finally {
            resolveFairReadyOnce();
        }
    };

    window.BEOS_FLUSH_FAIR_SYNC = flushFairDirty;

    /**
     * Picks `count` questions from `bank` with:
     * 1) No repeats from the previous `cooldown` exams (default 3) whenever mathematically possible.
     * 2) Even cycle coverage across the entire bank (max appearances - min appearances <= 1).
     * 3) Stored per account (local cache + synced to Firestore users/{uid}/progress/fair_pools_<subject>).
     */
    window.BEOS_PICK_FAIR = function (poolKey, bank, count, options) {
        if (!Array.isArray(bank) || !bank.length || count <= 0) return [];
        const take = Math.min(count, bank.length);
        const cooldown = Math.max(0, Number.isInteger(Number(options && options.cooldown)) ? Number(options.cooldown) : 3);

        const validItems = bank.map((item, idx) => ({
            item,
            id: String((item && item.id) || `idx_${idx}`)
        }));

        const state = readFairState(poolKey);
        const nextExam = state.examNo + 1;
        const prevStats = state.stats || {};

        const validIdSet = new Set();
        const eligible = [];
        const cooled = [];

        // Randomize first so ties within the same count / recency are strictly uniform
        fyShuffle(validItems).forEach((entry) => {
            validIdSet.add(entry.id);
            const rec = prevStats[entry.id];
            const c = rec && Number.isFinite(Number(rec.c)) ? Math.max(0, Number(rec.c)) : 0;
            const l = rec && Number.isFinite(Number(rec.l)) ? Math.max(0, Number(rec.l)) : 0;
            const blocked = l > 0 && (nextExam - l) <= cooldown;
            const row = { item: entry.item, id: entry.id, c, l };
            if (blocked) cooled.push(row);
            else eligible.push(row);
        });

        // Eligible (not seen in last 3 exams): pick lowest appearance count first so every item gets equal coverage
        eligible.sort((a, b) => a.c - b.c);
        // Cooldown fallback (only used if bank size < (cooldown + 1) * take): oldest exam first, then lowest count
        cooled.sort((a, b) => (a.l - b.l) || (a.c - b.c));

        const chosen = eligible.concat(cooled).slice(0, take);

        // Persist updated stats, pruning IDs no longer in bank
        const nextStats = {};
        validIdSet.forEach((id) => {
            const rec = prevStats[id];
            if (rec && (Number(rec.c) > 0 || Number(rec.l) > 0)) {
                nextStats[id] = { c: Math.max(0, Number(rec.c) || 0), l: Math.max(0, Number(rec.l) || 0) };
            }
        });
        chosen.forEach((row) => {
            nextStats[row.id] = { c: row.c + 1, l: nextExam };
        });

        const nextState = { examNo: nextExam, stats: nextStats };
        writeFairState(poolKey, nextState);
        scheduleFairFlush(poolKey, nextState);

        return fyShuffle(chosen.map((row) => row.item));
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
