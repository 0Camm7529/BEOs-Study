// Shared controller for /nhap_diem/diem/lop{10,11,12}_{slug}.html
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
    SUBJECT_MAP,
    parseQuickScore,
    formatScore,
    formatInputScore,
    getSubjectData,
    calcSemesterAvg,
    calcSubjectYearAvg,
    createGradesStore
} from "/public/grades-core.js?v=1";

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

const grade = Number(document.body.dataset.grade) || 10;
const slug = String(document.body.dataset.subject || "toan");
const meta = SUBJECT_MAP[slug] || SUBJECT_MAP.toan;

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
            : "fa-solid fa-circle-check";
    const span = document.createElement("span");
    span.textContent = text;
    syncNote.append(icon, span);
}

store.onStatus(setSyncStatus);

function activateTab(tabId) {
    tabButtons.forEach((btn) => {
        const isActive = btn.dataset.tab === tabId;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
    });
    panels.forEach((panel) => {
        panel.classList.toggle("active", panel.dataset.panel === tabId);
    });
    if (tabId === "canam") {
        renderYearTab();
    }
}

tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));
});

function buildInputRow({ label, field, txIndex, value, semKey, inputsRef }) {
    const row = document.createElement("div");
    row.className = "grade-input-row";

    const metaBox = document.createElement("div");
    metaBox.className = "grade-input-meta";

    const lbl = document.createElement("label");
    lbl.className = "grade-input-label";
    lbl.textContent = label;

    const hint = document.createElement("span");
    hint.className = "grade-input-hint";
    hint.textContent = "";

    const inputId = `${semKey}-${field}-${txIndex ?? 0}`;
    lbl.setAttribute("for", inputId);

    const input = document.createElement("input");
    input.id = inputId;
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.className = "grade-input-box";
    input.placeholder = "—";
    input.value = formatInputScore(value);

    const handlePreview = () => {
        const res = parseQuickScore(input.value);
        if (!res.ok) {
            row.classList.add("is-error");
            hint.className = "grade-input-hint error";
            hint.textContent = res.error;
            return;
        }
        row.classList.remove("is-error");
        if (res.value !== null && res.rounded) {
            hint.className = "grade-input-hint";
            hint.textContent = `${String(res.raw).replace(".", ",")} → ${formatScore(res.value)}`;
        } else {
            hint.textContent = "";
        }
    };

    const handleCommit = () => {
        const res = parseQuickScore(input.value);
        if (!res.ok) {
            row.classList.add("is-error");
            hint.className = "grade-input-hint error";
            hint.textContent = res.error;
            return false;
        }
        row.classList.remove("is-error");
        if (res.value !== null && res.rounded) {
            hint.className = "grade-input-hint";
            hint.textContent = `${String(res.raw).replace(".", ",")} → ${formatScore(res.value)}`;
        } else {
            hint.textContent = "";
        }
        input.value = formatInputScore(res.value);
        store.setScore(grade, slug, semKey, field, txIndex ?? 0, res.value);
        updateSemesterAvg(semKey);
        renderYearTab();
        return true;
    };

    input.addEventListener("input", handlePreview);
    input.addEventListener("blur", handleCommit);
    input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            if (handleCommit()) {
                const idx = inputsRef.indexOf(input);
                if (idx >= 0 && idx < inputsRef.length - 1) {
                    inputsRef[idx + 1].focus();
                    inputsRef[idx + 1].select();
                } else {
                    input.blur();
                }
            }
        }
    });

    metaBox.append(lbl, hint);
    row.append(metaBox, input);
    inputsRef.push(input);
    return row;
}

function updateSemesterAvg(semKey) {
    const txCount = semKey === "hk1" ? meta.tx1 : meta.tx2;
    const sub = getSubjectData(store.getBook(), grade, slug);
    const avg = calcSemesterAvg(sub[semKey], txCount);
    const scoreEl = document.getElementById(`${semKey}-avg-score`);
    if (scoreEl) {
        scoreEl.textContent = formatScore(avg);
        scoreEl.classList.toggle("empty", avg === null);
    }
}

function renderSemesterTab(semKey) {
    const txCount = semKey === "hk1" ? meta.tx1 : meta.tx2;
    const list = document.getElementById(`${semKey}-input-list`);
    if (!list) return;
    const sub = getSubjectData(store.getBook(), grade, slug);
    const semData = sub[semKey];
    list.textContent = "";
    const inputsRef = [];

    for (let i = 0; i < txCount; i++) {
        list.appendChild(buildInputRow({
            label: `Điểm Thường Xuyên ${i + 1}`,
            field: "tx",
            txIndex: i,
            value: semData.tx[i],
            semKey,
            inputsRef
        }));
    }

    list.appendChild(buildInputRow({
        label: "Điểm Giữa Kì",
        field: "gk",
        value: semData.gk,
        semKey,
        inputsRef
    }));

    list.appendChild(buildInputRow({
        label: "Điểm Cuối Kì",
        field: "ck",
        value: semData.ck,
        semKey,
        inputsRef
    }));

    updateSemesterAvg(semKey);
}

function renderYearTab() {
    const book = store.getBook();
    const sub = getSubjectData(book, grade, slug);
    const hk1Avg = calcSemesterAvg(sub.hk1, meta.tx1);
    const hk2Avg = calcSemesterAvg(sub.hk2, meta.tx2);
    const yearAvg = calcSubjectYearAvg(book, grade, slug);

    const yearScoreEl = document.getElementById("canam-avg-score");
    if (yearScoreEl) {
        yearScoreEl.textContent = formatScore(yearAvg);
        yearScoreEl.classList.toggle("empty", yearAvg === null);
    }

    const tbody = document.getElementById("canam-table-body");
    if (!tbody) return;
    tbody.textContent = "";

    const maxTx = Math.max(meta.tx1, meta.tx2);

    const appendRow = (label, v1, v2, isSummary = false) => {
        const tr = document.createElement("tr");
        if (isSummary) tr.className = "summary-row";

        const tdLabel = document.createElement("td");
        tdLabel.textContent = label;

        const td1 = document.createElement("td");
        if (v1 === null || v1 === undefined) td1.className = "empty";
        td1.textContent = v1 === undefined ? "" : formatScore(v1);

        const td2 = document.createElement("td");
        if (v2 === null || v2 === undefined) td2.className = "empty";
        td2.textContent = v2 === undefined ? "" : formatScore(v2);

        tr.append(tdLabel, td1, td2);
        tbody.appendChild(tr);
    };

    for (let i = 0; i < maxTx; i++) {
        const val1 = i < meta.tx1 ? sub.hk1.tx[i] : undefined;
        const val2 = i < meta.tx2 ? sub.hk2.tx[i] : undefined;
        appendRow(`Thường xuyên ${i + 1}`, val1, val2);
    }

    appendRow("Giữa kì", sub.hk1.gk, sub.hk2.gk);
    appendRow("Cuối kì", sub.hk1.ck, sub.hk2.ck);
    appendRow("TB học kì", hk1Avg, hk2Avg, true);
}

document.getElementById("hk1-clear-btn")?.addEventListener("click", () => {
    store.clearSemester(grade, slug, "hk1");
    renderSemesterTab("hk1");
    renderYearTab();
});

document.getElementById("hk2-clear-btn")?.addEventListener("click", () => {
    store.clearSemester(grade, slug, "hk2");
    renderSemesterTab("hk2");
    renderYearTab();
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
                        window.location.replace("../../index.html");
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
        // Ignore header sync errors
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
    backLink.href = "../../home/index.html";
    backLink.className = "grades-svip-gate-btn";
    const homeIcon = document.createElement("i");
    homeIcon.className = "fa-solid fa-house";
    homeIcon.setAttribute("aria-hidden", "true");
    const btnText = document.createElement("span");
    btnText.textContent = "Quay về trang chủ";
    backLink.append(homeIcon, btnText);

    loadingEl.append(iconWrap, tag, title, desc, backLink);
}

window.addEventListener("beos:logout-request", async () => {
    await store.flushNow().catch(() => {});
    clearSessionLogin();
    await signOut(auth).catch(() => {});
    window.location.replace("../../index.html");
});

setPersistence(auth, browserLocalPersistence).then(() => {
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            clearSessionLogin();
            window.location.replace(`../../index.html?next=/nhap_diem/diem/lop${grade}_${slug}.html`);
            return;
        }
        if (isSessionExpired(user)) {
            clearSessionLogin();
            await signOut(auth).catch(() => {});
            window.location.replace(`../../index.html?next=/nhap_diem/diem/lop${grade}_${slug}.html`);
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
        renderSemesterTab("hk1");
        renderSemesterTab("hk2");
        renderYearTab();
        if (loadingEl) loadingEl.classList.add("hidden");
        if (contentEl) contentEl.classList.remove("hidden");
    });
});
