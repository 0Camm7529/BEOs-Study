/* BEOs Study — Theme Controller (instant switch, zero animation lag, zero FOUC) */
(function () {
    'use strict';

    const STORAGE_KEY = 'beos_theme';
    const root = document.documentElement;

    function normalizeTheme(value) {
        return value === 'light' ? 'light' : 'dark';
    }

    function readSavedTheme() {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw === 'light' || raw === 'dark') return raw;
        } catch {
            // Storage unavailable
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
        const persist = !opts || opts.persist !== false;

        root.setAttribute('data-theme', next);
        syncButtons(next);
        if (persist) {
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
        return applyTheme(getTheme() === 'light' ? 'dark' : 'light', { persist: true });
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
    applyTheme(readSavedTheme(), { persist: false });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindButtons, { once: true });
    } else {
        bindButtons();
    }

    // Sync across open tabs
    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
            applyTheme(e.newValue, { persist: false });
        }
    });

    window.BeosTheme = {
        get: getTheme,
        set: (t) => applyTheme(t, { persist: true }),
        toggle: toggleTheme,
        apply: applyTheme,
        syncButtons,
    };
})();
