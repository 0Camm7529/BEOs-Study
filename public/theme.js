/* BEOs Study — Theme Controller (load synchronously in <head> to prevent FOUC) */
(function () {
    'use strict';

    const STORAGE_KEY = 'beos_theme';
    const root = document.documentElement;
    let switchTimer = null;
    let activeTransition = null;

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

    function getOriginPoint(originEl, event) {
        const vw = window.innerWidth || document.documentElement.clientWidth || 1024;
        const vh = window.innerHeight || document.documentElement.clientHeight || 768;
        if (originEl && typeof originEl.getBoundingClientRect === 'function') {
            const rect = originEl.getBoundingClientRect();
            if (rect.width > 0 || rect.height > 0) {
                return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, vw, vh };
            }
        }
        if (event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY) && (event.clientX > 0 || event.clientY > 0)) {
            return { x: event.clientX, y: event.clientY, vw, vh };
        }
        return { x: vw - 60, y: 32, vw, vh };
    }

    function runFallbackTransition(next, persist) {
        root.classList.add('theme-switching');
        if (switchTimer) window.clearTimeout(switchTimer);
        // Trigger transition cleanly on the next frame to prevent instant snap
        commitThemeDOM(next, persist);
        switchTimer = window.setTimeout(() => {
            root.classList.remove('theme-switching');
            switchTimer = null;
        }, 380);
    }

    function applyTheme(theme, opts) {
        const next = normalizeTheme(theme);
        const animate = Boolean(opts && opts.animate);
        const persist = !opts || opts.persist !== false;

        if (!animate || prefersReducedMotion()) {
            commitThemeDOM(next, persist);
            return next;
        }

        // Preferred path: 60/120fps GPU-composited circular clip-path reveal from the toggle button
        if (typeof document.startViewTransition === 'function' && typeof root.animate === 'function') {
            try {
                if (activeTransition && typeof activeTransition.skipTransition === 'function') {
                    activeTransition.skipTransition();
                }
                const { x, y, vw, vh } = getOriginPoint(opts.originEl, opts.event);
                const endRadius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));

                const transition = document.startViewTransition(() => {
                    commitThemeDOM(next, persist);
                });
                activeTransition = transition;

                if (transition && transition.ready && typeof transition.ready.then === 'function') {
                    transition.ready.then(() => {
                        try {
                            root.animate(
                                {
                                    clipPath: [
                                        `circle(0px at ${x}px ${y}px)`,
                                        `circle(${Math.ceil(endRadius)}px at ${x}px ${y}px)`
                                    ]
                                },
                                {
                                    duration: 460,
                                    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                                    pseudoElement: '::view-transition-new(root)'
                                }
                            );
                        } catch {
                            // Pseudo-element animation unsupported; view transition still completes cleanly
                        }
                    }).catch(() => {});
                }

                if (transition && transition.finished && typeof transition.finished.finally === 'function') {
                    transition.finished.finally(() => {
                        if (activeTransition === transition) activeTransition = null;
                    });
                } else {
                    activeTransition = null;
                }
                return next;
            } catch {
                activeTransition = null;
            }
        }

        // Fallback path: lightweight targeted CSS transitions
        runFallbackTransition(next, persist);
        return next;
    }

    function toggleTheme(event, originEl) {
        return applyTheme(getTheme() === 'light' ? 'dark' : 'light', {
            animate: true,
            persist: true,
            event,
            originEl: originEl || (event && event.currentTarget) || null,
        });
    }

    function bindButtons() {
        document.querySelectorAll('.theme-toggle-btn, [data-theme-toggle]').forEach((btn) => {
            if (btn.dataset.beosThemeBound === '1') return;
            btn.dataset.beosThemeBound = '1';
            btn.addEventListener('click', (e) => toggleTheme(e, btn));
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
