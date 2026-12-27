/* BEOs Study — Theme Controller (load synchronously in <head> to prevent FOUC) */
(function () {
    'use strict';

    const STORAGE_KEY = 'beos_theme';
    const root = document.documentElement;
    let switchTimer = null;

    function normalizeTheme(value) {
        return value === 'light' ? 'light' : 'dark';
    }

    function readSavedTheme() {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw === 'light' || raw === 'dark') return raw;
        } catch {
            // Storage unavailable (private mode / blocked)
        }
        return 'dark';
    }

    function saveTheme(theme) {
        try {
            window.localStorage.setItem(STORAGE_KEY, theme);
        } catch {
            // Ignore storage write errors
        }
    }

    function getTheme() {
        return normalizeTheme(root.getAttribute('data-theme') || readSavedTheme());
    }

    function syncButtons(theme) {
        const isLight = theme === 'light';
        const label = isLight ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng';
        document.querySelectorAll('.theme-toggle-btn, [data-theme-toggle]').forEach((btn) => {
            btn.setAttribute('aria-pressed', String(isLight));
            btn.setAttribute('aria-label', label);
            btn.setAttribute('title', label);
        });
    }

    function applyTheme(theme, opts) {
        const next = normalizeTheme(theme);
        const animate = Boolean(opts && opts.animate);

        if (animate) {
            root.classList.add('theme-switching');
            if (switchTimer) window.clearTimeout(switchTimer);
            switchTimer = window.setTimeout(() => {
                root.classList.remove('theme-switching');
                switchTimer = null;
            }, 260);
        }

        root.setAttribute('data-theme', next);
        syncButtons(next);

        if (!opts || opts.persist !== false) {
            saveTheme(next);
        }

        try {
            window.dispatchEvent(new CustomEvent('beos:theme-changed', { detail: { theme: next } }));
        } catch {
            // Ignore CustomEvent issues
        }
        return next;
    }

    function toggleTheme() {
        return applyTheme(getTheme() === 'light' ? 'dark' : 'light', { animate: true, persist: true });
    }

    function bindButtons() {
        document.querySelectorAll('.theme-toggle-btn, [data-theme-toggle]').forEach((btn) => {
            if (btn.dataset.beosThemeBound === '1') return;
            btn.dataset.beosThemeBound = '1';
            btn.addEventListener('click', toggleTheme);
        });
        syncButtons(getTheme());
    }

    // Apply immediately before first paint (no flash of wrong theme)
    applyTheme(readSavedTheme(), { animate: false, persist: false });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindButtons, { once: true });
    } else {
        bindButtons();
    }

    // Sync across open tabs
    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
            applyTheme(e.newValue, { animate: true, persist: false });
        }
    });

    window.BeosTheme = {
        get: getTheme,
        set: (t) => applyTheme(t, { animate: true, persist: true }),
        toggle: toggleTheme,
        apply: applyTheme,
        syncButtons,
    };
})();
