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

    function prefersReducedMotion() {
        try {
            return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        } catch {
            return false;
        }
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

    function commitThemeDOM(next, persist) {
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
    }

    function applyTheme(theme, opts) {
        const next = normalizeTheme(theme);
        const animate = Boolean(opts && opts.animate);
        const persist = !opts || opts.persist !== false;

        if (!animate || prefersReducedMotion()) {
            commitThemeDOM(next, persist);
            return next;
        }

        // Preferred path: silky GPU-composited dissolve across gradients, borders, shadows & text
        if (typeof document.startViewTransition === 'function') {
            try {
                document.startViewTransition(() => {
                    commitThemeDOM(next, persist);
                });
                return next;
            } catch {
                // Fall through to CSS transition fallback
            }
        }

        // Fallback path: smooth CSS property transitions
        root.classList.add('theme-switching');
        if (switchTimer) window.clearTimeout(switchTimer);
        commitThemeDOM(next, persist);
        switchTimer = window.setTimeout(() => {
            root.classList.remove('theme-switching');
            switchTimer = null;
        }, 420);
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
