// BEOs Study — Nhập Điểm shared core (formulas, quick input, per-UID local + Firestore sync)
import {
    getFirestore,
    doc,
    getDoc,
    setDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

export const GRADES = Object.freeze([10, 11, 12]);

// Exact TX column counts from user specification screenshot
export const SUBJECTS = Object.freeze([
    { slug: "toan", name: "Toán", icon: "fa-solid fa-square-root-variable", tx1: 4, tx2: 5 },
    { slug: "vatli", name: "Vật Lí", icon: "fa-solid fa-atom", tx1: 3, tx2: 4 },
    { slug: "hoahoc", name: "Hoá Học", icon: "fa-solid fa-flask", tx1: 3, tx2: 4 },
    { slug: "sinhhoc", name: "Sinh Học", icon: "fa-solid fa-dna", tx1: 3, tx2: 3 },
    { slug: "tinhoc", name: "Tin Học", icon: "fa-solid fa-code", tx1: 3, tx2: 3 },
    { slug: "nguvan", name: "Ngữ Văn", icon: "fa-solid fa-feather-pointed", tx1: 4, tx2: 4 },
    { slug: "lichsu", name: "Lịch Sử", icon: "fa-solid fa-landmark", tx1: 3, tx2: 3 },
    { slug: "tienganh", name: "Tiếng Anh", icon: "fa-solid fa-language", tx1: 4, tx2: 4 },
    { slug: "gdqpan", name: "GDQP AN", icon: "fa-solid fa-shield-halved", tx1: 2, tx2: 2 }
]);

export const SUBJECT_MAP = Object.freeze(
    Object.fromEntries(SUBJECTS.map((s) => [s.slug, s]))
);

// Combinations built strictly from the 9 tracked subjects (A00 featured first)
export const COMBINATIONS = Object.freeze([
    { code: "A00", subjects: ["toan", "vatli", "hoahoc"], label: "Toán, Lí, Hoá" },
    { code: "A01", subjects: ["toan", "vatli", "tienganh"], label: "Toán, Lí, Anh" },
    { code: "B00", subjects: ["toan", "hoahoc", "sinhhoc"], label: "Toán, Hoá, Sinh" },
    { code: "A02", subjects: ["toan", "vatli", "sinhhoc"], label: "Toán, Lí, Sinh" },
    { code: "D01", subjects: ["toan", "nguvan", "tienganh"], label: "Toán, Văn, Anh" },
    { code: "D07", subjects: ["toan", "hoahoc", "tienganh"], label: "Toán, Hoá, Anh" },
    { code: "C01", subjects: ["toan", "nguvan", "vatli"], label: "Toán, Văn, Lí" },
    { code: "C03", subjects: ["toan", "nguvan", "lichsu"], label: "Toán, Văn, Sử" },
    { code: "D14", subjects: ["nguvan", "lichsu", "tienganh"], label: "Văn, Sử, Anh" }
]);

const STORAGE_PREFIX = "beos_grades_v1_";
const PROGRESS_DOC_ID = "grades_v1";

/**
 * Round to 1 decimal place (standard half-up rounding: 6.25 -> 6.3).
 */
export function round1(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    return Math.round((value + 1e-9) * 10) / 10;
}

/**
 * Format numeric score using Vietnamese comma decimal (e.g. 6.3 -> "6,3").
 */
export function formatScore(value, fallback = "—") {
    if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
    return round1(value).toFixed(1).replace(".", ",");
}

/**
 * Format numeric score with 1 decimal for text inputs (e.g. 6.3 -> "6,3").
 */
export function formatInputScore(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) return "";
    return round1(value).toFixed(1).replace(".", ",");
}

/**
 * Parse quick grade input:
 * - "" -> { ok: true, value: null, raw: null, rounded: false }
 * - "625" -> 6.25 -> rounded 6.3
 * - "6,25" / "6.25" -> 6.25 -> rounded 6.3
 * - "75" -> 7.5
 * - "05" -> 0.5
 * - "100" -> 10.0
 * - "1000" -> 10.0
 * - "8" -> 8.0
 * Valid range: [0, 10]
 */
export function parseQuickScore(input) {
    const cleaned = String(input ?? "").trim().replace(/\s+/g, "").replace(/,/g, ".");
    if (!cleaned) {
        return { ok: true, value: null, raw: null, rounded: false };
    }

    let rawNum = NaN;

    if (/^\d+$/.test(cleaned)) {
        const intVal = Number(cleaned);
        if (cleaned.length >= 2 && cleaned.startsWith("0")) {
            // e.g. "05" -> 0.5, "075" -> 0.75
            rawNum = intVal / Math.pow(10, cleaned.length - 1);
        } else if (intVal <= 10) {
            rawNum = intVal;
        } else if (intVal <= 99) {
            rawNum = intVal / 10;
        } else if (intVal === 100) {
            rawNum = 10;
        } else if (intVal <= 1000) {
            rawNum = intVal / 100;
        } else {
            return { ok: false, error: "Điểm hợp lệ từ 0 đến 10" };
        }
    } else if (/^\d+(?:\.\d+)?$/.test(cleaned)) {
        rawNum = Number(cleaned);
    } else {
        return { ok: false, error: "Chỉ nhập số (VD: 8, 7.5 hoặc 625)" };
    }

    if (!Number.isFinite(rawNum) || rawNum < 0 || rawNum > 10) {
        return { ok: false, error: "Điểm phải từ 0 đến 10" };
    }

    const roundedVal = round1(rawNum);
    const wasRounded = Math.abs(rawNum - roundedVal) > 1e-6;
    return {
        ok: true,
        value: roundedVal,
        raw: Math.round((rawNum + 1e-9) * 100) / 100,
        rounded: wasRounded
    };
}

export function createEmptySemester(txCount) {
    return {
        tx: Array.from({ length: txCount }, () => null),
        gk: null,
        ck: null
    };
}

export function createEmptyGradeBook() {
    const grades = {};
    for (const g of GRADES) {
        const subjects = {};
        for (const s of SUBJECTS) {
            subjects[s.slug] = {
                hk1: createEmptySemester(s.tx1),
                hk2: createEmptySemester(s.tx2)
            };
        }
        grades[String(g)] = subjects;
    }
    return {
        version: 1,
        calcMode: "year", // "year" | "semester"
        updatedAt: 0,
        grades
    };
}

function sanitizeScore(v) {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 10) return null;
    return round1(n);
}

export function normalizeGradeBook(raw) {
    const base = createEmptyGradeBook();
    if (!raw || typeof raw !== "object") return base;

    base.calcMode = raw.calcMode === "semester" ? "semester" : "year";
    base.updatedAt = Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : 0;

    const rawGrades = raw.grades && typeof raw.grades === "object" ? raw.grades : {};
    for (const g of GRADES) {
        const gKey = String(g);
        const srcGrade = rawGrades[gKey] && typeof rawGrades[gKey] === "object" ? rawGrades[gKey] : {};
        for (const s of SUBJECTS) {
            const srcSub = srcGrade[s.slug] && typeof srcGrade[s.slug] === "object" ? srcGrade[s.slug] : {};
            for (const [semKey, txCount] of [["hk1", s.tx1], ["hk2", s.tx2]]) {
                const srcSem = srcSub[semKey] && typeof srcSub[semKey] === "object" ? srcSub[semKey] : {};
                const srcTx = Array.isArray(srcSem.tx) ? srcSem.tx : [];
                base.grades[gKey][s.slug][semKey] = {
                    tx: Array.from({ length: txCount }, (_, idx) => sanitizeScore(srcTx[idx])),
                    gk: sanitizeScore(srcSem.gk),
                    ck: sanitizeScore(srcSem.ck)
                };
            }
        }
    }
    return base;
}

export function getSubjectData(book, grade, slug) {
    const gKey = String(grade);
    const meta = SUBJECT_MAP[slug];
    if (!meta) return null;
    if (!book?.grades?.[gKey]?.[slug]) {
        return {
            hk1: createEmptySemester(meta.tx1),
            hk2: createEmptySemester(meta.tx2)
        };
    }
    return book.grades[gKey][slug];
}

/**
 * Semester average: (TX x1 + GK x2 + CK x3) / total weight of entered scores.
 * Supports partial entries seamlessly.
 */
export function calcSemesterAvg(semData, txCount) {
    if (!semData || typeof semData !== "object") return null;
    let sum = 0;
    let weight = 0;
    const txArr = Array.isArray(semData.tx) ? semData.tx : [];
    for (let i = 0; i < txCount; i++) {
        const v = sanitizeScore(txArr[i]);
        if (v !== null) {
            sum += v * 1;
            weight += 1;
        }
    }
    const gk = sanitizeScore(semData.gk);
    if (gk !== null) {
        sum += gk * 2;
        weight += 2;
    }
    const ck = sanitizeScore(semData.ck);
    if (ck !== null) {
        sum += ck * 3;
        weight += 3;
    }
    if (weight === 0) return null;
    return round1(sum / weight);
}

/**
 * Count entered columns and total columns for a semester.
 */
export function countSemesterEntries(semData, txCount) {
    const total = txCount + 2;
    if (!semData || typeof semData !== "object") return { entered: 0, total };
    let entered = 0;
    const txArr = Array.isArray(semData.tx) ? semData.tx : [];
    for (let i = 0; i < txCount; i++) {
        if (sanitizeScore(txArr[i]) !== null) entered++;
    }
    if (sanitizeScore(semData.gk) !== null) entered++;
    if (sanitizeScore(semData.ck) !== null) entered++;
    return { entered, total };
}

/**
 * Whole-year subject average: (HK1 x1 + HK2 x2) / 3.
 * Supports partial entries (if only HK1 or only HK2 has scores).
 */
export function calcSubjectYearAvg(book, grade, slug) {
    const meta = SUBJECT_MAP[slug];
    if (!meta) return null;
    const sub = getSubjectData(book, grade, slug);
    const hk1 = calcSemesterAvg(sub.hk1, meta.tx1);
    const hk2 = calcSemesterAvg(sub.hk2, meta.tx2);
    if (hk1 !== null && hk2 !== null) return round1((hk1 + hk2 * 2) / 3);
    if (hk1 !== null) return hk1;
    if (hk2 !== null) return hk2;
    return null;
}

/**
 * Average of all subjects in a grade for a specific semester ("hk1" | "hk2").
 */
export function calcGradeSemesterAvg(book, grade, semKey) {
    let sum = 0;
    let count = 0;
    for (const s of SUBJECTS) {
        const sub = getSubjectData(book, grade, s.slug);
        const avg = calcSemesterAvg(sub[semKey], semKey === "hk1" ? s.tx1 : s.tx2);
        if (avg !== null) {
            sum += avg;
            count++;
        }
    }
    return count > 0 ? round1(sum / count) : null;
}

/**
 * Average of all subjects' CN score in a grade.
 */
export function calcGradeYearAvg(book, grade) {
    let sum = 0;
    let count = 0;
    for (const s of SUBJECTS) {
        const avg = calcSubjectYearAvg(book, grade, s.slug);
        if (avg !== null) {
            sum += avg;
            count++;
        }
    }
    return count > 0 ? round1(sum / count) : null;
}

/**
 * Overall 3-year THPT average:
 * - mode === "year": (CN10 + CN11 + CN12) / count
 * - mode === "semester": (HK1_10 + HK2_10 + HK1_11 + HK2_11 + HK1_12 + HK2_12) / count
 */
export function calcThreeYearOverall(book, mode = "year") {
    let sum = 0;
    let count = 0;
    if (mode === "semester") {
        for (const g of GRADES) {
            for (const semKey of ["hk1", "hk2"]) {
                const v = calcGradeSemesterAvg(book, g, semKey);
                if (v !== null) {
                    sum += v;
                    count++;
                }
            }
        }
    } else {
        for (const g of GRADES) {
            const v = calcGradeYearAvg(book, g);
            if (v !== null) {
                sum += v;
                count++;
            }
        }
    }
    return {
        avg: count > 0 ? round1(sum / count) : null,
        count,
        total: mode === "semester" ? 6 : 3
    };
}

/**
 * Subject's 3-year average (average of its entered CN10, CN11, CN12).
 */
export function calcSubjectThreeYearAvg(book, slug) {
    let sum = 0;
    let count = 0;
    const byGrade = {};
    for (const g of GRADES) {
        const v = calcSubjectYearAvg(book, g, slug);
        byGrade[String(g)] = v;
        if (v !== null) {
            sum += v;
            count++;
        }
    }
    return {
        avg: count > 0 ? round1(sum / count) : null,
        count,
        byGrade
    };
}

/**
 * Sum of 3 subjects' 3-year CN averages for a combination (e.g. A00 = Toán + Lí + Hoá).
 */
export function calcComboScore(book, combo) {
    let sum = 0;
    let entered = 0;
    const parts = combo.subjects.map((slug) => {
        const meta = SUBJECT_MAP[slug];
        const res = calcSubjectThreeYearAvg(book, slug);
        if (res.avg !== null) {
            sum += res.avg;
            entered++;
        }
        return { slug, name: meta.name, avg: res.avg };
    });
    return {
        total: entered > 0 ? round1(sum) : null,
        entered,
        complete: entered === 3,
        parts
    };
}

// --- Local + Firestore Sync Manager (owner-only under users/{uid}/progress/grades_v1) ---

export function createGradesStore(app) {
    const db = getFirestore(app);
    let uid = null;
    let book = createEmptyGradeBook();
    let saveTimer = null;
    let dirty = false;
    let statusCb = null;

    function emitStatus(state, message) {
        if (typeof statusCb === "function") statusCb(state, message);
    }

    function storageKey(targetUid) {
        return `${STORAGE_PREFIX}${targetUid}`;
    }

    function readLocal(targetUid) {
        try {
            const raw = window.localStorage.getItem(storageKey(targetUid));
            if (!raw) return null;
            return normalizeGradeBook(JSON.parse(raw));
        } catch {
            return null;
        }
    }

    function writeLocal(targetUid, data) {
        try {
            window.localStorage.setItem(storageKey(targetUid), JSON.stringify(data));
        } catch {
            // Ignore quota/private mode errors
        }
    }

    async function pushToCloud() {
        if (!uid || !dirty) return;
        const targetUid = uid;
        const snapshotData = JSON.parse(JSON.stringify(book));
        dirty = false;
        emitStatus("saving", "Đang đồng bộ...");
        try {
            const ref = doc(db, "users", targetUid, "progress", PROGRESS_DOC_ID);
            await setDoc(ref, {
                version: 1,
                calcMode: snapshotData.calcMode,
                updatedAt: snapshotData.updatedAt,
                gradesJson: JSON.stringify(snapshotData.grades)
            });
            emitStatus("saved", "Đã đồng bộ Firebase");
        } catch {
            dirty = true;
            emitStatus("error", "Chưa đồng bộ được, đã lưu tạm");
        }
    }

    function scheduleSync() {
        if (!uid) return;
        book.updatedAt = Date.now();
        dirty = true;
        writeLocal(uid, book);
        emitStatus("saving", "Đang lưu...");
        if (saveTimer) window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(() => {
            saveTimer = null;
            void pushToCloud();
        }, 420);
    }

    async function flushNow() {
        if (saveTimer) {
            window.clearTimeout(saveTimer);
            saveTimer = null;
        }
        await pushToCloud();
    }

    window.addEventListener("pagehide", () => {
        if (dirty) void flushNow();
    });
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden" && dirty) void flushNow();
    });

    function parseCloudDoc(data) {
        if (!data || typeof data !== "object") return null;
        if (typeof data.gradesJson === "string") {
            try {
                const parsedGrades = JSON.parse(data.gradesJson);
                return normalizeGradeBook({
                    version: data.version || 1,
                    calcMode: data.calcMode || "year",
                    updatedAt: data.updatedAt || 0,
                    grades: parsedGrades
                });
            } catch {
                return null;
            }
        }
        if (data.grades && typeof data.grades === "object") {
            return normalizeGradeBook(data);
        }
        return null;
    }

    async function loadForUser(targetUid) {
        uid = targetUid;
        const local = readLocal(targetUid);
        if (local) {
            book = local;
        } else {
            book = createEmptyGradeBook();
        }
        try {
            const ref = doc(db, "users", targetUid, "progress", PROGRESS_DOC_ID);
            const snap = await getDoc(ref);
            if (snap.exists()) {
                const remote = parseCloudDoc(snap.data());
                if (remote) {
                    if (!local || remote.updatedAt >= local.updatedAt) {
                        book = remote;
                        writeLocal(targetUid, book);
                        dirty = false;
                        emitStatus("saved", "Đã đồng bộ Firebase");
                    } else if (local.updatedAt > remote.updatedAt) {
                        dirty = true;
                        void pushToCloud();
                    }
                }
            } else if (local && local.updatedAt > 0) {
                dirty = true;
                void pushToCloud();
            } else {
                emitStatus("saved", "Đã kết nối Firebase");
            }
        } catch {
            emitStatus("error", "Đang dùng bản lưu trên máy");
        }
        return book;
    }

    function setScore(grade, slug, semKey, field, txIndex, value) {
        const gKey = String(grade);
        const meta = SUBJECT_MAP[slug];
        if (!meta || (semKey !== "hk1" && semKey !== "hk2")) return book;
        if (!book.grades[gKey]?.[slug]?.[semKey]) return book;
        const target = book.grades[gKey][slug][semKey];
        const clean = sanitizeScore(value);
        if (field === "tx") {
            const max = semKey === "hk1" ? meta.tx1 : meta.tx2;
            if (txIndex >= 0 && txIndex < max) {
                target.tx[txIndex] = clean;
            }
        } else if (field === "gk" || field === "ck") {
            target[field] = clean;
        }
        scheduleSync();
        return book;
    }

    function clearSemester(grade, slug, semKey) {
        const gKey = String(grade);
        const meta = SUBJECT_MAP[slug];
        if (!meta || (semKey !== "hk1" && semKey !== "hk2")) return book;
        const txCount = semKey === "hk1" ? meta.tx1 : meta.tx2;
        book.grades[gKey][slug][semKey] = createEmptySemester(txCount);
        scheduleSync();
        return book;
    }

    function setCalcMode(mode) {
        const next = mode === "semester" ? "semester" : "year";
        if (book.calcMode === next) return book;
        book.calcMode = next;
        scheduleSync();
        return book;
    }

    return {
        getBook: () => book,
        loadForUser,
        setScore,
        clearSemester,
        setCalcMode,
        flushNow,
        onStatus: (cb) => { statusCb = cb; }
    };
}
