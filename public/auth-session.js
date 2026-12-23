export const AUTH_SESSION_KEY = "beos_auth_session_v1";
export const AUTH_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 1 ngày (24 giờ)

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
    const now = Date.now();
    try {
        const raw = localStorage.getItem(AUTH_SESSION_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.uid === user.uid && Number.isFinite(parsed.loginAt)) {
                return (now - parsed.loginAt) >= AUTH_SESSION_TTL_MS;
            }
        }
    } catch {}

    // Fallback cho phiên đăng nhập có sẵn trước khi bật lưu 1 ngày
    const lastSignInMs = Date.parse(user.metadata && user.metadata.lastSignInTime || "");
    if (Number.isFinite(lastSignInMs) && (now - lastSignInMs) >= AUTH_SESSION_TTL_MS) {
        return true;
    }

    try {
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({
            uid: user.uid,
            loginAt: Number.isFinite(lastSignInMs) ? lastSignInMs : now
        }));
    } catch {}
    return false;
}
