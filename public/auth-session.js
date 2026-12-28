export const AUTH_SESSION_KEY = "beos_auth_session_v1";
export const AUTH_SESSION_TTL_MS = Infinity; // Đăng nhập vĩnh viễn cho đến khi người dùng đăng xuất

export function markSessionLogin(user) {
    try {
        if (!user || !user.uid) return;
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({
            uid: user.uid,
            loginAt: Date.now()
        }));
    } catch {}
}

export function clearSessionLogin() {
    try {
        localStorage.removeItem(AUTH_SESSION_KEY);
    } catch {}
}

export function isSessionExpired(user) {
    if (!user || !user.uid) return false;
    try {
        const raw = localStorage.getItem(AUTH_SESSION_KEY);
        if (!raw) {
            markSessionLogin(user);
        } else {
            const parsed = JSON.parse(raw);
            if (!parsed || parsed.uid !== user.uid) {
                markSessionLogin(user);
            }
        }
    } catch {}
    return false;
}
