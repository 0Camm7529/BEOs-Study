// Shared vertical drawer + VIP modal wiring for /nhap_diem pages
(function () {
    'use strict';

    const openBtn = document.getElementById('menu-open-btn');
    const closeBtn = document.getElementById('menu-close-btn');
    const drawer = document.getElementById('side-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    const subjectGroup = document.getElementById('subject-group');
    const subjectToggle = document.getElementById('subject-toggle-btn');

    function setMenuOpen(isOpen) {
        if (!drawer || !backdrop || !openBtn) return;
        drawer.classList.toggle('open', isOpen);
        backdrop.classList.toggle('open', isOpen);
        document.body.classList.toggle('menu-open', isOpen);
        openBtn.setAttribute('aria-expanded', String(isOpen));
        drawer.setAttribute('aria-hidden', String(!isOpen));
    }

    openBtn?.addEventListener('click', () => setMenuOpen(true));
    closeBtn?.addEventListener('click', () => setMenuOpen(false));
    backdrop?.addEventListener('click', () => setMenuOpen(false));

    const vipBackdrop = document.getElementById('vip-modal-backdrop');
    function setVipOpen(isOpen) {
        if (!vipBackdrop) return;
        vipBackdrop.classList.toggle('open', isOpen);
        vipBackdrop.setAttribute('aria-hidden', String(!isOpen));
        if (isOpen && drawer?.classList.contains('open')) setMenuOpen(false);
    }

    document.getElementById('vip-open-top')?.addEventListener('click', () => setVipOpen(true));
    document.getElementById('vip-open-drawer')?.addEventListener('click', () => setVipOpen(true));
    document.getElementById('vip-close-btn')?.addEventListener('click', () => setVipOpen(false));
    vipBackdrop?.addEventListener('click', (e) => {
        if (e.target === vipBackdrop) setVipOpen(false);
    });

    subjectToggle?.addEventListener('click', () => {
        const isOpen = subjectGroup.classList.toggle('open');
        subjectToggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.querySelectorAll('.submenu-semester-toggle').forEach((btn) => {
        btn.addEventListener('click', () => {
            const sem = btn.closest('.submenu-semester');
            if (!sem) return;
            const isOpen = sem.classList.toggle('open');
            btn.setAttribute('aria-expanded', String(isOpen));
        });
    });

    const utilityBox = document.getElementById('utility-drawer-box');
    const utilityToggle = document.getElementById('utility-drawer-toggle');
    utilityToggle?.addEventListener('click', () => {
        const isOpen = utilityBox.classList.toggle('open');
        utilityToggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (vipBackdrop?.classList.contains('open')) setVipOpen(false);
            else if (drawer?.classList.contains('open')) setMenuOpen(false);
        }
    });

    // Logout button delegates cleanly to Firebase signOut inside page module if bound, or via settings
    document.getElementById('logout-btn')?.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('beos:logout-request'));
    });
})();
