// Shared controller for /nhap_diem/index.html
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
    getAuth,
    setPersistence,
    browserLocalPersistence,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { clearSessionLogin, isSessionExpired } from "/public/auth-session.js?v=2";
import {
    GRADES,
    SUBJECTS,
    COMBINATIONS,
    formatScore,
    getSubjectData,
    calcSemesterAvg,
    calcSubjectYearAvg,
    calcGradeSemesterAvg,
    calcGradeYearAvg,
    calcThreeYearOverall,
    calcSubjectThreeYearAvg,
    calcComboScore,
    createGradesStore
} from "/public/grades-core.js?v=2";

const firebaseConfig = {
    apiKey: "AIzaSyDJL_n10kSDc1qa0BQK1bArF40Toundrcg",
    authDomain: "beos-34c67.firebaseapp.com",
    projectId: "beos-34c67",
    storageBucket: "beos-34c67.firebasestorage.app",
    messagingSenderId: "189164399322",
    appId: "1:189164399322:web:ac83d4c779820e668293e3",
    measurementId: "G-FH14Z9T85N"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const store = createGradesStore(app);

const syncNote = document.getElementById("grades-sync-note");
const loadingEl = document.getElementById("grades-loading");
const contentEl = document.getElementById("grades-content");
const topbarCoinsEl = document.getElementById("topbar-coins");
const drawerCoinsEl = document.getElementById("drawer-coins");
const navUsernameEl = document.getElementById("nav-username");
const drawerAvatarEl = document.getElementById("drawer-avatar");
const adminDrawerBox = document.getElementById("admin-drawer-box");

const tabButtons = Array.from(document.querySelectorAll(".grades-tab[data-tab]"));
const panels = Array.from(document.querySelectorAll(".grades-panel[data-panel]"));

function setSyncStatus(state, text) {
    if (!syncNote) return;
    syncNote.className = `grades-sync-note ${state || ""}`;
    syncNote.textContent = "";
    const icon = document.createElement("i");
    icon.className = state === "saving"
        ? "fa-solid fa-spinner fa-spin"
        : state === "error"
            ? "fa-solid fa-triangle-exclamation"
            : "fa-solid fa-cloud-check";
    if (state === "saved") icon.className = "fa-solid fa-circle-check";
    const span = document.createElement("span");
    span.textContent = text;
    syncNote.append(icon, span);
}

store.onStatus(setSyncStatus);

function getInitialTab() {
    const params = new URLSearchParams(window.location.search);
    const t = String(params.get("tab") || window.location.hash.replace(/^#/, "") || "").toLowerCase();
    if (t === "lop11" || t === "11") return "lop11";
    if (t === "lop12" || t === "12") return "lop12";
    if (t === "tonghop" || t === "summary") return "tonghop";
    return "lop10";
}

function activateTab(tabId) {
    tabButtons.forEach((btn) => {
        const isActive = btn.dataset.tab === tabId;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
    });
    panels.forEach((panel) => {
        panel.classList.toggle("active", panel.dataset.panel === tabId);
    });
    try {
        const url = new URL(window.location.href);
        url.searchParams.set("tab", tabId);
        window.history.replaceState({}, "", url.toString());
    } catch {
        // Ignore history errors
    }
}

tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));
});

function renderGradeGrid(grade) {
    const grid = document.getElementById(`grid-lop${grade}`);
    if (!grid) return;
    const book = store.getBook();
    grid.textContent = "";

    SUBJECTS.forEach((subj) => {
        const sub = getSubjectData(book, grade, subj.slug);
        const hk1Avg = calcSemesterAvg(sub.hk1, subj.tx1);
        const hk2Avg = calcSemesterAvg(sub.hk2, subj.tx2);
        const yearAvg = calcSubjectYearAvg(book, grade, subj.slug);

        const a = document.createElement("a");
        a.href = `diem/lop${grade}_${subj.slug}.html`;
        a.className = "grade-subject-card";

        const head = document.createElement("div");
        head.className = "grade-subject-head";

        const left = document.createElement("div");
        left.className = "grade-subject-left";

        const iconBox = document.createElement("span");
        iconBox.className = "grade-subject-icon";
        const icon = document.createElement("i");
        icon.className = subj.icon;
        iconBox.appendChild(icon);

        const name = document.createElement("span");
        name.className = "grade-subject-name";
        name.textContent = subj.name;
        left.append(iconBox, name);
        head.appendChild(left);

        const stats = document.createElement("div");
        stats.className = "grade-subject-stats";

        const items = [
            { label: "HK 1", value: hk1Avg, isYear: false },
            { label: "HK 2", value: hk2Avg, isYear: false },
            { label: "TBCN", value: yearAvg, isYear: true }
        ];

        items.forEach((item) => {
            const cell = document.createElement("div");
            cell.className = item.isYear ? "grade-subject-stat is-year" : "grade-subject-stat";

            const lbl = document.createElement("span");
            lbl.className = "grade-subject-stat-label";
            lbl.textContent = item.label;

            const val = document.createElement("span");
            val.className = item.value === null
                ? "grade-subject-stat-val empty"
                : "grade-subject-stat-val";
            val.textContent = formatScore(item.value);

            cell.append(lbl, val);
            stats.appendChild(cell);
        });

        a.append(head, stats);
        grid.appendChild(a);
    });
}

function renderSummaryTab() {
    const book = store.getBook();
    const mode = book.calcMode === "semester" ? "semester" : "year";

    const overallEl = document.getElementById("summary-overall-score");
    const subEl = document.getElementById("summary-overall-sub");
    const miniGrid = document.getElementById("summary-mini-grid");
    const modeYearBtn = document.getElementById("mode-year-btn");
    const modeSemBtn = document.getElementById("mode-semester-btn");

    modeYearBtn?.classList.toggle("active", mode === "year");
    modeYearBtn?.setAttribute("aria-pressed", String(mode === "year"));
    modeSemBtn?.classList.toggle("active", mode === "semester");
    modeSemBtn?.setAttribute("aria-pressed", String(mode === "semester"));

    const overall = calcThreeYearOverall(book, mode);
    if (overallEl) {
        overallEl.textContent = formatScore(overall.avg);
        overallEl.classList.toggle("empty", overall.avg === null);
    }
    if (subEl) {
        subEl.textContent = mode === "semester"
            ? "(HK1 10 + HK2 10 + HK1 11 + HK2 11 + HK1 12 + HK2 12) / 6"
            : "(CN 10 + CN 11 + CN 12) / 3";
    }

    if (miniGrid) {
        miniGrid.textContent = "";
        miniGrid.className = mode === "semester" ? "grades-mini-grid cols-6" : "grades-mini-grid";
        if (mode === "semester") {
            GRADES.forEach((g) => {
                ["hk1", "hk2"].forEach((semKey) => {
                    const val = calcGradeSemesterAvg(book, g, semKey);
                    const item = document.createElement("div");
                    item.className = "grades-mini-item";
                    const lbl = document.createElement("span");
                    lbl.className = "grades-mini-label";
                    lbl.textContent = `${semKey === "hk1" ? "HK1" : "HK2"} (${g})`;
                    const v = document.createElement("span");
                    v.className = "grades-mini-val";
                    v.textContent = formatScore(val);
                    item.append(lbl, v);
                    miniGrid.appendChild(item);
                });
            });
        } else {
            GRADES.forEach((g) => {
                const val = calcGradeYearAvg(book, g);
                const item = document.createElement("div");
                item.className = "grades-mini-item";
                const lbl = document.createElement("span");
                lbl.className = "grades-mini-label";
                lbl.textContent = `Cả năm ${g}`;
                const v = document.createElement("span");
                v.className = "grades-mini-val";
                v.textContent = formatScore(val);
                item.append(lbl, v);
                miniGrid.appendChild(item);
            });
        }
    }

    // Subject 3-year list (name left, score right)
    const subjectList = document.getElementById("summary-subject-list");
    if (subjectList) {
        subjectList.textContent = "";
        SUBJECTS.forEach((subj) => {
            const res = calcSubjectThreeYearAvg(book, subj.slug);
            const row = document.createElement("div");
            row.className = "grades-row-card";

            const left = document.createElement("div");
            const name = document.createElement("div");
            name.className = "grades-row-name";
            name.textContent = subj.name;
            const sub = document.createElement("div");
            sub.className = "grades-row-sub";
            sub.textContent = `Lớp 10: ${formatScore(res.byGrade["10"])} · Lớp 11: ${formatScore(res.byGrade["11"])} · Lớp 12: ${formatScore(res.byGrade["12"])}`;
            left.append(name, sub);

            const score = document.createElement("span");
            score.className = res.avg === null ? "grades-row-score empty" : "grades-row-score";
            score.textContent = formatScore(res.avg);

            row.append(left, score);
            subjectList.appendChild(row);
        });
    }

    // Combinations (A00 featured first: CN of Toán + Vật Lí + Hoá Học)
    const comboGrid = document.getElementById("summary-combo-grid");
    if (comboGrid) {
        comboGrid.textContent = "";
        COMBINATIONS.forEach((combo) => {
            const res = calcComboScore(book, combo);
            const card = document.createElement("div");
            card.className = combo.code === "A00" ? "grades-combo-card featured" : "grades-combo-card";

            const top = document.createElement("div");
            top.className = "grades-combo-top";
            const code = document.createElement("span");
            code.className = "grades-combo-code";
            code.textContent = combo.code;
            const total = document.createElement("span");
            total.className = res.total === null ? "grades-combo-score empty" : "grades-combo-score";
            total.textContent = formatScore(res.total);
            top.append(code, total);

            const parts = document.createElement("div");
            parts.className = "grades-combo-parts";
            parts.textContent = res.parts
                .map((p) => `${p.name}: ${formatScore(p.avg)}`)
                .join(" + ");

            card.append(top, parts);
            comboGrid.appendChild(card);
        });
    }
}

function renderAll() {
    GRADES.forEach((g) => renderGradeGrid(g));
    renderSummaryTab();
}

document.getElementById("mode-year-btn")?.addEventListener("click", () => {
    store.setCalcMode("year");
    renderSummaryTab();
});

document.getElementById("mode-semester-btn")?.addEventListener("click", () => {
    store.setCalcMode("semester");
    renderSummaryTab();
});

function renderCoins(value) {
    const num = Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
    const formatted = num.toLocaleString("vi-VN");
    if (topbarCoinsEl) topbarCoinsEl.textContent = formatted;
    if (drawerCoinsEl) drawerCoinsEl.textContent = formatted;
}

async function syncAccountHeader(user) {
    const displayName = user.displayName || (user.email ? user.email.split("@")[0] : "Học sinh");
    if (navUsernameEl) navUsernameEl.textContent = displayName;
    if (drawerAvatarEl && user.photoURL) {
        drawerAvatarEl.textContent = "";
        const img = document.createElement("img");
        img.src = user.photoURL;
        img.alt = displayName;
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
        drawerAvatarEl.appendChild(img);
    }
    try {
        const token = await user.getIdToken();
        const res = await fetch("/api/giftcode/me", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
            renderCoins(data.coins);
            if (adminDrawerBox) {
                adminDrawerBox.classList.toggle("hidden", data.isAdmin !== true);
            }
            if (window.BeosVipUI?.applyAccountState) {
                window.BeosVipUI.applyAccountState({
                    coins: data.coins,
                    isAdmin: data.isAdmin === true,
                    isVip: data.isVip === true,
                    vipUntil: data.vipUntil || null,
                    isSvip: data.isSvip === true,
                    svipUntil: data.svipUntil || null,
                    accountRole: data.accountRole || null,
                    getToken: () => user.getIdToken(),
                    onBalanceUpdate: renderCoins
                });
            }
            if (window.BeosSettingsUI?.init) {
                window.BeosSettingsUI.init({
                    user,
                    onSignOut: async () => {
                        clearSessionLogin();
                        await signOut(auth).catch(() => {});
                        window.location.replace("../index.html");
                    }
                });
                window.BeosSettingsUI.setAccountState({
                    coins: data.coins,
                    isAdmin: data.isAdmin === true,
                    isVip: data.isVip === true,
                    vipUntil: data.vipUntil || null,
                    isSvip: data.isSvip === true,
                    svipUntil: data.svipUntil || null,
                    accountRole: data.accountRole || null
                });
            }
            return data;
        }
        return null;
    } catch {
        // Keep header functional even if API is momentarily slow
        return null;
    }
}

function showSvipLocked(message) {
    if (syncNote) syncNote.classList.add("hidden");
    const tabsEl = document.querySelector(".grades-tabs");
    if (tabsEl) tabsEl.classList.add("hidden");
    if (contentEl) contentEl.classList.add("hidden");
    if (!loadingEl) return;
    loadingEl.className = "grades-svip-gate";
    loadingEl.textContent = "";

    const iconWrap = document.createElement("div");
    iconWrap.className = "grades-svip-gate-icon";
    const lockIcon = document.createElement("i");
    lockIcon.className = "fa-solid fa-lock";
    lockIcon.setAttribute("aria-hidden", "true");
    iconWrap.appendChild(lockIcon);

    const tag = document.createElement("img");
    tag.src = "/assets/aistudio/svip_tag_f80f4e55.png";
    tag.alt = "SVIP";
    tag.className = "grades-svip-gate-tag";
    tag.draggable = false;

    const title = document.createElement("h2");
    title.textContent = "Chỉ dành cho SVIP";

    const desc = document.createElement("p");
    desc.textContent = message || "Tính năng Nhập Điểm chỉ dành cho tài khoản SVIP.";

    const backLink = document.createElement("a");
    backLink.href = "../home/index.html";
    backLink.className = "grades-svip-gate-btn";
    const homeIcon = document.createElement("i");
    homeIcon.className = "fa-solid fa-house";
    homeIcon.setAttribute("aria-hidden", "true");
    const btnText = document.createElement("span");
    btnText.textContent = "Quay về trang chủ";
    backLink.append(homeIcon, btnText);

    loadingEl.append(iconWrap, tag, title, desc, backLink);
}

activateTab(getInitialTab());

window.addEventListener("beos:logout-request", async () => {
    await store.flushNow().catch(() => {});
    clearSessionLogin();
    await signOut(auth).catch(() => {});
    window.location.replace("../index.html");
});

setPersistence(auth, browserLocalPersistence).then(() => {
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            clearSessionLogin();
            window.location.replace("../index.html?next=/nhap_diem/");
            return;
        }
        if (isSessionExpired(user)) {
            clearSessionLogin();
            await signOut(auth).catch(() => {});
            window.location.replace("../index.html?next=/nhap_diem/");
            return;
        }
        const acct = await syncAccountHeader(user);
        if (!acct) {
            showSvipLocked("Không thể xác minh quyền truy cập. Vui lòng thử lại.");
            return;
        }
        if (!(acct.isAdmin === true || acct.isSvip === true)) {
            showSvipLocked("Tính năng Nhập Điểm chỉ dành cho tài khoản SVIP.");
            return;
        }
        await store.loadForUser(user.uid);
        renderAll();
        if (loadingEl) loadingEl.classList.add("hidden");
        if (contentEl) contentEl.classList.remove("hidden");
    });
});
