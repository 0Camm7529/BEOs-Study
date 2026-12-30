(function () {
    'use strict';

    const EMAIL_DOMAIN = '@beosstudio.app';
    const ROLE_META = {
        ADMIN: { label: 'TEACHER', cls: 'role-admin', icon: 'fa-solid fa-shield-halved', img: '/assets/aistudio/teacher_tag_8b92dd04.png' },
        TEACHER: { label: 'TEACHER', cls: 'role-admin', icon: 'fa-solid fa-shield-halved', img: '/assets/aistudio/teacher_tag_8b92dd04.png' },
        SVIP: { label: 'SVIP', cls: 'role-svip', icon: 'fa-solid fa-gem', img: '/assets/aistudio/svip_tag_f80f4e55.png' },
        VIP: { label: 'VIP', cls: 'role-vip', icon: 'fa-solid fa-crown', img: '/assets/aistudio/vip_tag_2c9cc4dd.png' },
        STUDENT: { label: 'STUDENT', cls: 'role-student', icon: 'fa-solid fa-user-graduate', img: '/assets/aistudio/student_tag_40792853.png' },
    };

    const state = {
        user: null,
        coins: 0,
        isAdmin: false,
        isVip: false,
        vipUntil: null,
        isSvip: false,
        svipUntil: null,
        accountRole: 'STUDENT',
        onSignOut: null,
        tab: 'info', // 'info' | 'delete'
        isDeleting: false,
        deleteError: null,
        needsReauth: false,
        confirmText: '',
        stats: {
            uid: null,
            loading: false,
            error: null,
            loadedAt: 0,
            count: 0,
            avgScore: null,
            totalSeconds: 0,
        },
    };

    const dom = {
        initialized: false,
        stylesInjected: false,
        backdrop: null,
        modal: null,
        tabInfoBtn: null,
        tabDeleteBtn: null,
        infoPane: null,
        deletePane: null,
        infoBody: null,
        deleteBody: null,
    };

    function injectStyles() {
        if (dom.stylesInjected) return;
        dom.stylesInjected = true;

        const style = document.createElement('style');
        style.id = 'beos-settings-styles';
        style.textContent = `
            button.drawer-box.settings-box {
                width: 100%;
                display: flex;
                flex-direction: row;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 11px 12px;
                margin-top: 8px;
                text-align: left;
                font-family: inherit;
                font-size: 0.84rem;
                font-weight: 800;
                background: rgba(15, 23, 42, 0.72);
                border: 1px solid rgba(96, 165, 250, 0.22);
                color: #e2e8f0;
                cursor: pointer;
                transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
            }
            button.drawer-box.settings-box.hidden {
                display: none !important;
            }
            button.drawer-box.settings-box:hover {
                background: rgba(30, 58, 138, 0.28);
                border-color: rgba(96, 165, 250, 0.42);
                color: #ffffff;
            }
            button.drawer-box.settings-box .admin-direct-left {
                display: inline-flex;
                align-items: center;
                gap: 9px;
                min-width: 0;
            }
            button.drawer-box.settings-box .admin-direct-left i {
                width: 18px;
                text-align: center;
                color: #60a5fa;
                font-size: 0.92rem;
                flex-shrink: 0;
            }
            button.drawer-box.settings-box .chevron {
                margin-left: auto;
                font-size: 0.72rem;
                color: #93c5fd;
                flex-shrink: 0;
            }

            .settings-modal {
                width: 100%;
                max-width: 470px;
                background: linear-gradient(180deg, rgba(14, 23, 42, 0.98) 0%, rgba(9, 14, 26, 0.99) 100%);
                border: 1px solid rgba(96, 165, 250, 0.3);
                border-radius: 20px;
                padding: 22px;
                box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
                display: flex;
                flex-direction: column;
                gap: 16px;
                max-height: calc(100dvh - 32px);
                overflow-y: auto;
            }
            .settings-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
            }
            .settings-title-wrap {
                display: flex;
                align-items: center;
                gap: 12px;
            }
            .settings-icon {
                width: 42px;
                height: 42px;
                border-radius: 13px;
                display: grid;
                place-items: center;
                background: rgba(59, 130, 246, 0.14);
                border: 1px solid rgba(96, 165, 250, 0.32);
                color: #60a5fa;
                font-size: 1.05rem;
                flex-shrink: 0;
            }
            .settings-title {
                font-size: 1.08rem;
                font-weight: 800;
                color: #f8fafc;
            }
            .settings-sub {
                font-size: 0.78rem;
                color: #94a3b8;
                margin-top: 2px;
            }

            .settings-tabs {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 6px;
                padding: 4px;
                border-radius: 12px;
                background: rgba(6, 11, 22, 0.7);
                border: 1px solid rgba(59, 130, 246, 0.14);
            }
            .settings-tab {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 7px;
                padding: 9px 10px;
                border: none;
                border-radius: 9px;
                background: transparent;
                color: #94a3b8;
                font-family: inherit;
                font-size: 0.82rem;
                font-weight: 700;
                cursor: pointer;
                transition: background-color 0.16s ease, color 0.16s ease;
            }
            .settings-tab:hover {
                color: #e2e8f0;
            }
            .settings-tab.active {
                background: rgba(37, 99, 235, 0.25);
                color: #ffffff;
                box-shadow: inset 0 0 0 1px rgba(96, 165, 250, 0.35);
            }
            .settings-tab.danger.active {
                background: rgba(239, 68, 68, 0.18);
                color: #fca5a5;
                box-shadow: inset 0 0 0 1px rgba(248, 113, 113, 0.38);
            }

            .settings-pane {
                display: flex;
                flex-direction: column;
                gap: 14px;
            }
            .settings-pane[hidden] {
                display: none !important;
            }

            .settings-profile-card {
                display: flex;
                align-items: center;
                gap: 14px;
                padding: 14px;
                border-radius: 14px;
                background: rgba(15, 23, 42, 0.65);
                border: 1px solid rgba(59, 130, 246, 0.16);
            }
            .settings-avatar {
                width: 50px;
                height: 50px;
                border-radius: 14px;
                background: linear-gradient(135deg, #2563eb, #1d4ed8);
                color: #ffffff;
                font-size: 1.25rem;
                font-weight: 800;
                display: grid;
                place-items: center;
                overflow: hidden;
                flex-shrink: 0;
            }
            .settings-avatar img {
                width: 100%;
                height: 100%;
                object-fit: cover;
            }
            .settings-profile-meta {
                min-width: 0;
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
            .settings-display-name {
                font-size: 0.98rem;
                font-weight: 800;
                color: #f8fafc;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .settings-role-chip {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                width: fit-content;
                padding: 3px 9px;
                border-radius: 999px;
                font-size: 0.72rem;
                font-weight: 700;
            }
            .settings-role-chip.role-admin:not(.is-tag-img) {
                background: rgba(16, 185, 129, 0.16);
                color: #6ee7b7;
                border: 1px solid rgba(52, 211, 153, 0.35);
            }
            .settings-role-chip.role-vip:not(.is-tag-img) {
                background: rgba(245, 158, 11, 0.16);
                color: #fde68a;
                border: 1px solid rgba(251, 191, 36, 0.38);
            }
            .settings-role-chip.role-svip:not(.is-tag-img) {
                background: linear-gradient(135deg, rgba(245, 158, 11, 0.24), rgba(234, 88, 12, 0.28));
                color: #fdba74;
                border: 1px solid rgba(251, 146, 60, 0.62);
            }
            .settings-role-chip.role-student:not(.is-tag-img) {
                background: rgba(59, 130, 246, 0.14);
                color: #93c5fd;
                border: 1px solid rgba(96, 165, 250, 0.28);
            }
            .settings-role-chip.is-tag-img {
                padding: 0;
                border: none;
                background: none;
                background-color: transparent;
                box-shadow: none;
                border-radius: 0;
                line-height: 0;
                overflow: visible;
                flex: 0 1 auto;
                min-width: 0;
            }
            .settings-role-chip.is-tag-img .role-tag-img {
                height: 25px;
                width: auto;
                max-width: 100%;
                display: block;
                object-fit: contain;
                user-select: none;
                pointer-events: none;
            }

            .settings-stats-grid {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 8px;
                margin-bottom: 14px;
            }
            .settings-stat-card {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 4px;
                padding: 11px 8px;
                border-radius: 13px;
                background: rgba(6, 11, 22, 0.7);
                border: 1px solid rgba(96, 165, 250, 0.16);
                text-align: center;
                min-width: 0;
            }
            .settings-stat-icon {
                font-size: 0.9rem;
                margin-bottom: 1px;
            }
            .settings-stat-card.is-count .settings-stat-icon { color: #60a5fa; }
            .settings-stat-card.is-avg .settings-stat-icon { color: #34d399; }
            .settings-stat-card.is-time .settings-stat-icon { color: #fbbf24; }
            .settings-stat-value {
                font-size: 0.96rem;
                font-weight: 800;
                line-height: 1.2;
                color: #f8fafc;
                font-variant-numeric: tabular-nums;
                word-break: break-word;
            }
            .settings-stat-card.is-avg .settings-stat-value { color: #6ee7b7; }
            .settings-stat-card.is-time .settings-stat-value { color: #fde68a; font-size: 0.82rem; }
            .settings-stat-label {
                font-size: 0.67rem;
                font-weight: 600;
                color: #94a3b8;
                line-height: 1.25;
            }
            .settings-stats-note {
                margin: -8px 0 12px;
                font-size: 0.72rem;
                color: #fca5a5;
                text-align: center;
            }

            .settings-info-list {
                display: flex;
                flex-direction: column;
                border-radius: 14px;
                background: rgba(15, 23, 42, 0.55);
                border: 1px solid rgba(59, 130, 246, 0.14);
                overflow: hidden;
            }
            .settings-info-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 11px 14px;
                border-bottom: 1px solid rgba(59, 130, 246, 0.1);
                font-size: 0.84rem;
            }
            .settings-info-row:last-child {
                border-bottom: none;
            }
            .settings-info-label {
                color: #94a3b8;
                font-weight: 500;
                flex-shrink: 0;
            }
            .settings-info-value {
                color: #f1f5f9;
                font-weight: 700;
                text-align: right;
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                font-variant-numeric: tabular-nums;
            }
            .settings-info-value.gold {
                color: #fde68a;
            }
            .settings-uid-wrap {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                min-width: 0;
            }
            .settings-uid-text {
                font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                font-size: 0.76rem;
                color: #cbd5e1;
                max-width: 145px;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .settings-copy-mini {
                border: 1px solid rgba(96, 165, 250, 0.28);
                background: rgba(59, 130, 246, 0.1);
                color: #93c5fd;
                border-radius: 7px;
                padding: 3px 7px;
                font-size: 0.72rem;
                font-weight: 700;
                cursor: pointer;
                flex-shrink: 0;
            }
            .settings-copy-mini:hover {
                background: rgba(59, 130, 246, 0.22);
                color: #ffffff;
            }

            .settings-danger-box {
                display: flex;
                flex-direction: column;
                gap: 12px;
                padding: 15px;
                border-radius: 14px;
                background: rgba(127, 29, 29, 0.16);
                border: 1px solid rgba(248, 113, 113, 0.32);
            }
            .settings-danger-head {
                display: flex;
                align-items: center;
                gap: 9px;
                color: #fca5a5;
                font-size: 0.92rem;
                font-weight: 800;
            }
            .settings-danger-desc {
                font-size: 0.82rem;
                line-height: 1.55;
                color: #cbd5e1;
            }
            .settings-danger-list {
                margin: 0;
                padding-left: 18px;
                font-size: 0.8rem;
                color: #e2e8f0;
                line-height: 1.55;
            }
            .settings-confirm-label {
                font-size: 0.8rem;
                color: #cbd5e1;
                font-weight: 600;
            }
            .settings-confirm-label strong {
                color: #fca5a5;
                font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            }
            .settings-confirm-input {
                width: 100%;
                padding: 10px 12px;
                border-radius: 10px;
                border: 1px solid rgba(248, 113, 113, 0.36);
                background: rgba(6, 11, 22, 0.85);
                color: #f8fafc;
                font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                font-size: 0.9rem;
                font-weight: 700;
                letter-spacing: 0.08em;
                outline: none;
            }
            .settings-confirm-input:focus {
                border-color: #f87171;
            }
            .settings-delete-btn {
                width: 100%;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                padding: 11px 14px;
                border-radius: 11px;
                border: 1px solid rgba(248, 113, 113, 0.48);
                background: #dc2626;
                color: #ffffff;
                font-family: inherit;
                font-size: 0.86rem;
                font-weight: 800;
                cursor: pointer;
                transition: filter 0.16s ease, opacity 0.16s ease;
            }
            .settings-delete-btn:hover:not(:disabled) {
                filter: brightness(1.08);
            }
            .settings-delete-btn:disabled {
                opacity: 0.42;
                cursor: not-allowed;
            }
            .settings-reauth-btn {
                width: 100%;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                padding: 10px 14px;
                border-radius: 11px;
                border: 1px solid rgba(96, 165, 250, 0.42);
                background: rgba(37, 99, 235, 0.24);
                color: #dbeafe;
                font-family: inherit;
                font-size: 0.84rem;
                font-weight: 700;
                cursor: pointer;
            }
            .settings-reauth-btn:hover {
                background: rgba(37, 99, 235, 0.36);
            }
            .settings-alert {
                font-size: 0.8rem;
                line-height: 1.45;
                padding: 10px 12px;
                border-radius: 10px;
                background: rgba(239, 68, 68, 0.16);
                border: 1px solid rgba(248, 113, 113, 0.38);
                color: #fecaca;
            }
            .settings-admin-note {
                display: flex;
                align-items: flex-start;
                gap: 10px;
                padding: 14px;
                border-radius: 12px;
                background: rgba(16, 185, 129, 0.1);
                border: 1px solid rgba(52, 211, 153, 0.32);
                color: #d1fae5;
                font-size: 0.83rem;
                line-height: 1.5;
            }
            .settings-admin-note i {
                color: #34d399;
                margin-top: 2px;
                flex-shrink: 0;
            }
        `;
        document.head.appendChild(style);
    }

    function formatDateVi(isoOrDate) {
        if (!isoOrDate) return 'Không rõ';
        const d = new Date(isoOrDate);
        if (Number.isNaN(d.getTime())) return 'Không rõ';
        return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    function getProviderLabel(user) {
        if (!user || !Array.isArray(user.providerData) || user.providerData.length === 0) {
            return 'Không rõ';
        }
        const ids = user.providerData.map((p) => p.providerId);
        if (ids.includes('google.com')) return 'Google';
        if (ids.includes('password')) return 'Tên đăng nhập & Mật khẩu';
        return ids[0];
    }

    function getAccountIdentifier(user) {
        if (!user || !user.email) return 'Chưa có';
        if (user.email.toLowerCase().endsWith(EMAIL_DOMAIN)) {
            return user.email.slice(0, -EMAIL_DOMAIN.length);
        }
        return user.email;
    }

    function getIdentifierLabel(user) {
        if (user && user.email && user.email.toLowerCase().endsWith(EMAIL_DOMAIN)) {
            return 'Tên đăng nhập';
        }
        return 'Email';
    }

    function createInfoRow(label, valueNodeOrText, extraClass) {
        const row = document.createElement('div');
        row.className = 'settings-info-row';

        const labelEl = document.createElement('span');
        labelEl.className = 'settings-info-label';
        labelEl.textContent = label;
        row.appendChild(labelEl);

        if (valueNodeOrText instanceof Node) {
            row.appendChild(valueNodeOrText);
        } else {
            const valEl = document.createElement('span');
            valEl.className = 'settings-info-value' + (extraClass ? ' ' + extraClass : '');
            valEl.textContent = valueNodeOrText;
            row.appendChild(valEl);
        }
        return row;
    }

    function renderInfoPane() {
        if (!dom.infoBody) return;
        dom.infoBody.textContent = '';

        const user = state.user;
        const displayName = user
            ? (user.displayName || getAccountIdentifier(user) || 'Người dùng')
            : 'Chưa đăng nhập';

        // Profile header
        const card = document.createElement('div');
        card.className = 'settings-profile-card';

        const avatar = document.createElement('div');
        avatar.className = 'settings-avatar';
        if (user && user.photoURL) {
            const img = document.createElement('img');
            img.src = user.photoURL;
            img.alt = 'Avatar';
            img.referrerPolicy = 'no-referrer';
            avatar.appendChild(img);
        } else {
            avatar.textContent = (displayName || 'U').trim().charAt(0).toUpperCase();
        }
        card.appendChild(avatar);

        const meta = document.createElement('div');
        meta.className = 'settings-profile-meta';

        const nameEl = document.createElement('div');
        nameEl.className = 'settings-display-name';
        nameEl.textContent = displayName;
        meta.appendChild(nameEl);

        const roleKey = state.isAdmin ? 'ADMIN' : (state.isSvip ? 'SVIP' : (state.isVip ? 'VIP' : (state.accountRole || 'STUDENT')));
        const roleInfo = ROLE_META[roleKey] || ROLE_META.STUDENT;
        const roleChipWrap = document.createElement('div');
        roleChipWrap.style.display = 'inline-flex';
        roleChipWrap.style.flexWrap = 'nowrap';
        roleChipWrap.style.alignItems = 'center';
        roleChipWrap.style.gap = '4px';
        roleChipWrap.style.maxWidth = '100%';

        const makeTagChip = (metaInfo) => {
            const chip = document.createElement('span');
            if (metaInfo.img) {
                chip.className = `settings-role-chip ${metaInfo.cls} is-tag-img`;
                const img = document.createElement('img');
                img.src = metaInfo.img;
                img.alt = metaInfo.label;
                img.className = 'role-tag-img';
                img.draggable = false;
                chip.appendChild(img);
                return chip;
            }
            chip.className = `settings-role-chip ${metaInfo.cls}`;
            const ic = document.createElement('i');
            ic.className = metaInfo.icon;
            const tx = document.createElement('span');
            tx.textContent = metaInfo.label;
            chip.appendChild(ic);
            chip.appendChild(tx);
            return chip;
        };

        roleChipWrap.appendChild(makeTagChip(roleInfo));

        if (state.isVip && (state.isAdmin || state.isSvip)) {
            roleChipWrap.appendChild(makeTagChip(ROLE_META.VIP));
        }
        if (state.isSvip && state.isAdmin) {
            roleChipWrap.appendChild(makeTagChip(ROLE_META.SVIP));
        }
        meta.appendChild(roleChipWrap);

        card.appendChild(meta);
        dom.infoBody.appendChild(card);

        // Study statistics grid (count, avg score, total time)
        const stats = state.stats;
        const statsGrid = document.createElement('div');
        statsGrid.className = 'settings-stats-grid';

        const isLoadingStats = Boolean(stats.loading);
        const hasStats = !isLoadingStats && stats.uid === (user && user.uid) && !stats.error;
        const statItems = [
            {
                cls: 'is-count',
                icon: 'fa-solid fa-file-circle-check',
                label: 'Số bài đã làm',
                value: isLoadingStats ? '...' : (hasStats ? String(stats.count) : '—'),
            },
            {
                cls: 'is-avg',
                icon: 'fa-solid fa-chart-simple',
                label: 'Điểm trung bình',
                value: isLoadingStats ? '...' : (hasStats ? formatAvgScore(stats.avgScore) : '—'),
            },
            {
                cls: 'is-time',
                icon: 'fa-regular fa-clock',
                label: 'Tổng thời gian làm bài',
                value: isLoadingStats ? '...' : (hasStats ? formatStudyTime(stats.totalSeconds) : '—'),
            },
        ];

        statItems.forEach((item) => {
            const box = document.createElement('div');
            box.className = `settings-stat-card ${item.cls}`;
            const ic = document.createElement('i');
            ic.className = `${item.icon} settings-stat-icon`;
            ic.setAttribute('aria-hidden', 'true');
            const val = document.createElement('div');
            val.className = 'settings-stat-value';
            val.textContent = item.value;
            const lbl = document.createElement('div');
            lbl.className = 'settings-stat-label';
            lbl.textContent = item.label;
            box.appendChild(ic);
            box.appendChild(val);
            box.appendChild(lbl);
            statsGrid.appendChild(box);
        });
        dom.infoBody.appendChild(statsGrid);

        if (!isLoadingStats && stats.error && stats.uid === (user && user.uid)) {
            const note = document.createElement('div');
            note.className = 'settings-stats-note';
            note.textContent = stats.error;
            dom.infoBody.appendChild(note);
        }

        // Info list
        const list = document.createElement('div');
        list.className = 'settings-info-list';

        list.appendChild(createInfoRow(getIdentifierLabel(user), getAccountIdentifier(user)));
        list.appendChild(createInfoRow('Phương thức', getProviderLabel(user)));
        list.appendChild(createInfoRow('Số dư Coins', `${Number(state.coins || 0).toLocaleString('vi-VN')} coins`, 'gold'));

        if (state.isVip && state.vipUntil) {
            list.appendChild(createInfoRow('Hạn VIP', formatDateVi(state.vipUntil), 'gold'));
        }
        if (state.isSvip && state.svipUntil) {
            list.appendChild(createInfoRow('Hạn SVIP', formatDateVi(state.svipUntil), 'gold'));
        }

        if (user && user.metadata && user.metadata.creationTime) {
            list.appendChild(createInfoRow('Ngày tạo', formatDateVi(user.metadata.creationTime)));
        }

        if (user && user.uid) {
            const uidWrap = document.createElement('span');
            uidWrap.className = 'settings-uid-wrap';
            const uidText = document.createElement('span');
            uidText.className = 'settings-uid-text';
            uidText.textContent = user.uid;
            uidText.title = user.uid;

            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'settings-copy-mini';
            copyBtn.textContent = 'Chép';
            copyBtn.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(user.uid);
                } catch {
                    const tmp = document.createElement('textarea');
                    tmp.value = user.uid;
                    document.body.appendChild(tmp);
                    tmp.select();
                    try { document.execCommand('copy'); } catch {}
                    document.body.removeChild(tmp);
                }
                copyBtn.textContent = 'Đã chép';
                setTimeout(() => { copyBtn.textContent = 'Chép'; }, 1600);
            });

            uidWrap.appendChild(uidText);
            uidWrap.appendChild(copyBtn);
            list.appendChild(createInfoRow('Mã UID', uidWrap));
        }

        dom.infoBody.appendChild(list);
    }

    function redirectToLogin(extraQuery) {
        const current = window.location.pathname;
        const target = extraQuery ? `/index.html?${extraQuery}` : `/index.html?next=${encodeURIComponent(current)}`;
        window.location.replace(target);
    }

    async function handleDeleteAccount() {
        if (state.isDeleting || state.isAdmin || !state.user) return;
        if (state.confirmText.trim().toUpperCase() !== 'XOA') return;

        state.isDeleting = true;
        state.deleteError = null;
        state.needsReauth = false;
        renderDeletePane();

        const user = state.user;
        const uid = user.uid;
        const apiKey = (user.auth && user.auth.config && user.auth.config.apiKey)
            || (user.auth && user.auth.app && user.auth.app.options && user.auth.app.options.apiKey)
            || '';

        try {
            const idToken = await user.getIdToken(true);

            // 1. Delete Firebase Auth account first so CREDENTIAL_TOO_OLD_LOGIN_AGAIN never wipes Firestore first.
            if (!apiKey) {
                throw new Error('Không xác định được cấu hình xác thực Firebase.');
            }
            const authRes = await fetch(
                `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${encodeURIComponent(apiKey)}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ idToken }),
                }
            );
            const authData = await authRes.json().catch(() => ({}));
            if (!authRes.ok) {
                const errMsg = authData && authData.error && authData.error.message ? authData.error.message : '';
                if (errMsg.includes('CREDENTIAL_TOO_OLD_LOGIN_AGAIN') || errMsg.includes('TOKEN_EXPIRED')) {
                    state.needsReauth = true;
                    state.deleteError = 'Vì lý do bảo mật, bạn cần đăng nhập lại trước khi xoá tài khoản.';
                    return;
                }
                throw new Error('Không thể xoá tài khoản đăng nhập. Vui lòng thử lại sau.');
            }

            // 2. Clean up Firestore profile & subcollections using the still-valid verified JWT.
            const apiRes = await fetch('/api/giftcode/delete-account', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${idToken}`,
                    'Content-Type': 'application/json',
                },
            });
            if (!apiRes.ok) {
                console.warn('Firestore cleanup after account delete returned', apiRes.status);
            }

            try {
                localStorage.removeItem(`beos_welcome_shown_${uid}`);
                sessionStorage.removeItem('beos_welcome_uid');
                sessionStorage.removeItem('beos_pending_exam_ticket');
            } catch {}

            if (typeof state.onSignOut === 'function') {
                try { await state.onSignOut(); } catch {}
            }
            redirectToLogin('deleted=1');
        } catch (err) {
            state.deleteError = err && err.message ? err.message : 'Có lỗi xảy ra khi xoá tài khoản.';
        } finally {
            state.isDeleting = false;
            renderDeletePane();
        }
    }

    function renderDeletePane() {
        if (!dom.deleteBody) return;
        dom.deleteBody.textContent = '';

        if (state.isAdmin) {
            const box = document.createElement('div');
            box.className = 'settings-admin-note';
            const icon = document.createElement('i');
            icon.className = 'fa-solid fa-shield-halved';
            const text = document.createElement('span');
            text.textContent = 'Tài khoản quản trị (Admin) được bảo vệ và không thể tự xoá từ giao diện này để tránh mất quyền quản lý hệ thống.';
            box.appendChild(icon);
            box.appendChild(text);
            dom.deleteBody.appendChild(box);
            return;
        }

        const box = document.createElement('div');
        box.className = 'settings-danger-box';

        const head = document.createElement('div');
        head.className = 'settings-danger-head';
        const hIcon = document.createElement('i');
        hIcon.className = 'fa-solid fa-triangle-exclamation';
        const hText = document.createElement('span');
        hText.textContent = 'Xoá tài khoản vĩnh viễn';
        head.appendChild(hIcon);
        head.appendChild(hText);
        box.appendChild(head);

        const desc = document.createElement('p');
        desc.className = 'settings-danger-desc';
        desc.textContent = 'Hành động này không thể hoàn tác. Toàn bộ dữ liệu sau sẽ bị xoá khỏi hệ thống:';
        box.appendChild(desc);

        const ul = document.createElement('ul');
        ul.className = 'settings-danger-list';
        [
            'Tài khoản đăng nhập của bạn',
            'Số dư Coins và trạng thái VIP còn lại',
            'Toàn bộ lịch sử làm bài và tiến trình ôn tập',
        ].forEach((item) => {
            const li = document.createElement('li');
            li.textContent = item;
            ul.appendChild(li);
        });
        box.appendChild(ul);

        const label = document.createElement('label');
        label.className = 'settings-confirm-label';
        label.setAttribute('for', 'beos-delete-confirm-input');
        label.appendChild(document.createTextNode('Nhập '));
        const strong = document.createElement('strong');
        strong.textContent = 'XOA';
        label.appendChild(strong);
        label.appendChild(document.createTextNode(' để xác nhận xoá:'));
        box.appendChild(label);

        const input = document.createElement('input');
        input.id = 'beos-delete-confirm-input';
        input.type = 'text';
        input.className = 'settings-confirm-input';
        input.placeholder = 'Nhập XOA';
        input.autocomplete = 'off';
        input.value = state.confirmText;
        input.disabled = state.isDeleting;
        box.appendChild(input);

        if (state.deleteError) {
            const alert = document.createElement('div');
            alert.className = 'settings-alert';
            alert.textContent = state.deleteError;
            box.appendChild(alert);
        }

        if (state.needsReauth) {
            const reauthBtn = document.createElement('button');
            reauthBtn.type = 'button';
            reauthBtn.className = 'settings-reauth-btn';
            reauthBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i><span>Đăng nhập lại để xác thực</span>';
            reauthBtn.addEventListener('click', async () => {
                if (typeof state.onSignOut === 'function') {
                    try { await state.onSignOut(); } catch {}
                }
                redirectToLogin();
            });
            box.appendChild(reauthBtn);
        }

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'settings-delete-btn';
        const isConfirmed = state.confirmText.trim().toUpperCase() === 'XOA';
        delBtn.disabled = !isConfirmed || state.isDeleting || !state.user;
        delBtn.textContent = state.isDeleting ? 'Đang xoá tài khoản...' : 'Xoá tài khoản vĩnh viễn';
        delBtn.addEventListener('click', handleDeleteAccount);
        box.appendChild(delBtn);

        input.addEventListener('input', () => {
            state.confirmText = input.value;
            delBtn.disabled = state.confirmText.trim().toUpperCase() !== 'XOA' || state.isDeleting || !state.user;
        });

        dom.deleteBody.appendChild(box);
    }

    function setTab(nextTab) {
        state.tab = nextTab === 'delete' ? 'delete' : 'info';
        if (dom.tabInfoBtn) dom.tabInfoBtn.classList.toggle('active', state.tab === 'info');
        if (dom.tabDeleteBtn) dom.tabDeleteBtn.classList.toggle('active', state.tab === 'delete');
        if (dom.infoPane) dom.infoPane.hidden = state.tab !== 'info';
        if (dom.deletePane) dom.deletePane.hidden = state.tab !== 'delete';
        if (state.tab === 'info') renderInfoPane();
        else renderDeletePane();
    }

    function closeModal() {
        if (!dom.backdrop || state.isDeleting) return;
        dom.backdrop.classList.remove('open');
        dom.backdrop.setAttribute('aria-hidden', 'true');
    }

    function readFirestoreNumber(field) {
        if (!field || typeof field !== 'object') return null;
        if (field.doubleValue !== undefined) {
            const n = Number(field.doubleValue);
            return Number.isFinite(n) ? n : null;
        }
        if (field.integerValue !== undefined) {
            const n = Number(field.integerValue);
            return Number.isFinite(n) ? n : null;
        }
        if (field.stringValue !== undefined) {
            const n = Number(String(field.stringValue).trim().replace(',', '.'));
            return Number.isFinite(n) ? n : null;
        }
        return null;
    }

    function formatAvgScore(val) {
        if (val === null || val === undefined || !Number.isFinite(val)) return '—';
        const rounded = Math.round(val * 100) / 100;
        return String(rounded).replace('.', ',');
    }

    function formatStudyTime(totalSeconds) {
        const secTotal = Math.max(0, Math.floor(Number(totalSeconds) || 0));
        if (secTotal === 0) return '0 giây';
        if (secTotal < 60) return `${secTotal} giây`;
        const hours = Math.floor(secTotal / 3600);
        const mins = Math.floor((secTotal % 3600) / 60);
        const secs = secTotal % 60;
        if (hours > 0) {
            return mins > 0 ? `${hours} giờ ${mins} phút` : `${hours} giờ`;
        }
        return secs > 0 ? `${mins} phút ${secs} giây` : `${mins} phút`;
    }

    async function loadExamStats(force = false) {
        const user = state.user;
        if (!user || !user.uid) return;
        const uid = user.uid;
        const now = Date.now();
        if (
            !force &&
            state.stats.uid === uid &&
            !state.stats.loading &&
            state.stats.loadedAt > 0 &&
            (now - state.stats.loadedAt) < 60000
        ) {
            return;
        }
        if (state.stats.loading && state.stats.uid === uid) return;

        state.stats = {
            uid,
            loading: true,
            error: null,
            loadedAt: 0,
            count: 0,
            avgScore: null,
            totalSeconds: 0,
        };
        if (dom.initialized && dom.backdrop && dom.backdrop.classList.contains('open')) {
            renderInfoPane();
        }

        try {
            const idToken = await user.getIdToken();
            const projectId = (user.auth && user.auth.app && user.auth.app.options && user.auth.app.options.projectId) || 'beos-34c67';
            let pageToken = '';
            let pages = 0;
            let count = 0;
            let scoreSum = 0;
            let scoreCount = 0;
            let totalSeconds = 0;

            do {
                const params = new URLSearchParams();
                params.set('pageSize', '300');
                params.append('mask.fieldPaths', 'totalScore');
                params.append('mask.fieldPaths', 'score');
                params.append('mask.fieldPaths', 'timeSpentSeconds');
                params.append('mask.fieldPaths', 'durationSec');
                if (pageToken) params.set('pageToken', pageToken);

                const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}/exam_results?${params.toString()}`;
                const res = await fetch(url, {
                    headers: { 'Authorization': `Bearer ${idToken}` },
                });
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }
                const data = await res.json();
                const docs = Array.isArray(data.documents) ? data.documents : [];
                for (const doc of docs) {
                    const fields = doc && doc.fields ? doc.fields : {};
                    count += 1;
                    const score = readFirestoreNumber(fields.totalScore);
                    const altScore = score !== null ? score : readFirestoreNumber(fields.score);
                    if (altScore !== null) {
                        scoreSum += altScore;
                        scoreCount += 1;
                    }
                    const secs = readFirestoreNumber(fields.timeSpentSeconds);
                    const altSecs = secs !== null ? secs : readFirestoreNumber(fields.durationSec);
                    if (altSecs !== null && altSecs > 0) {
                        totalSeconds += altSecs;
                    }
                }
                pageToken = data.nextPageToken || '';
                pages += 1;
            } while (pageToken && pages < 10);

            if (!state.user || state.user.uid !== uid) return;
            state.stats = {
                uid,
                loading: false,
                error: null,
                loadedAt: Date.now(),
                count,
                avgScore: scoreCount > 0 ? scoreSum / scoreCount : null,
                totalSeconds,
            };
        } catch (err) {
            if (!state.user || state.user.uid !== uid) return;
            console.warn('Could not load study stats:', err);
            state.stats = {
                uid,
                loading: false,
                error: 'Không tải được thống kê làm bài.',
                loadedAt: 0,
                count: 0,
                avgScore: null,
                totalSeconds: 0,
            };
        }

        if (dom.initialized && dom.backdrop && dom.backdrop.classList.contains('open')) {
            renderInfoPane();
        }
    }

    function openModal(initialTab) {
        initModal();
        if (!dom.backdrop) return;
        // Close slide-over drawer cleanly if open
        const drawer = document.getElementById('side-drawer');
        const dBackdrop = document.getElementById('drawer-backdrop');
        const menuOpenBtn = document.getElementById('menu-open-btn');
        if (drawer && drawer.classList.contains('open')) {
            drawer.classList.remove('open');
            drawer.setAttribute('aria-hidden', 'true');
        }
        if (dBackdrop) dBackdrop.classList.remove('open');
        document.body.classList.remove('menu-open');
        if (menuOpenBtn) menuOpenBtn.setAttribute('aria-expanded', 'false');

        state.deleteError = null;
        state.needsReauth = false;
        state.confirmText = '';
        setTab(initialTab || 'info');
        loadExamStats(false);
        dom.backdrop.classList.add('open');
        dom.backdrop.setAttribute('aria-hidden', 'false');
    }

    function buildModal() {
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';
        backdrop.id = 'settings-modal-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.setAttribute('aria-hidden', 'true');
        backdrop.setAttribute('aria-labelledby', 'settings-modal-title');

        const modal = document.createElement('div');
        modal.className = 'settings-modal';

        const head = document.createElement('div');
        head.className = 'settings-head';

        const titleWrap = document.createElement('div');
        titleWrap.className = 'settings-title-wrap';
        const iconBox = document.createElement('div');
        iconBox.className = 'settings-icon';
        const icon = document.createElement('i');
        icon.className = 'fa-solid fa-gear';
        iconBox.appendChild(icon);

        const titleText = document.createElement('div');
        const titleEl = document.createElement('div');
        titleEl.className = 'settings-title';
        titleEl.id = 'settings-modal-title';
        titleEl.textContent = 'Cài đặt';
        const subEl = document.createElement('div');
        subEl.className = 'settings-sub';
        subEl.textContent = 'Quản lý thông tin & bảo mật tài khoản';
        titleText.appendChild(titleEl);
        titleText.appendChild(subEl);

        titleWrap.appendChild(iconBox);
        titleWrap.appendChild(titleText);

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'drawer-close';
        closeBtn.setAttribute('aria-label', 'Đóng');
        closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        closeBtn.addEventListener('click', closeModal);

        head.appendChild(titleWrap);
        head.appendChild(closeBtn);
        modal.appendChild(head);

        // Tabs
        const tabs = document.createElement('div');
        tabs.className = 'settings-tabs';
        tabs.setAttribute('role', 'tablist');

        const tabInfo = document.createElement('button');
        tabInfo.type = 'button';
        tabInfo.className = 'settings-tab active';
        tabInfo.setAttribute('role', 'tab');
        tabInfo.innerHTML = '<i class="fa-regular fa-id-card"></i><span>Thông tin tài khoản</span>';
        tabInfo.addEventListener('click', () => setTab('info'));

        const tabDelete = document.createElement('button');
        tabDelete.type = 'button';
        tabDelete.className = 'settings-tab danger';
        tabDelete.setAttribute('role', 'tab');
        tabDelete.innerHTML = '<i class="fa-solid fa-trash-can"></i><span>Xoá tài khoản</span>';
        tabDelete.addEventListener('click', () => setTab('delete'));

        tabs.appendChild(tabInfo);
        tabs.appendChild(tabDelete);
        modal.appendChild(tabs);

        const infoPane = document.createElement('div');
        infoPane.className = 'settings-pane';
        const infoBody = document.createElement('div');
        infoBody.style.display = 'flex';
        infoBody.style.flexDirection = 'column';
        infoBody.style.gap = '12px';
        infoPane.appendChild(infoBody);

        const deletePane = document.createElement('div');
        deletePane.className = 'settings-pane';
        deletePane.hidden = true;
        const deleteBody = document.createElement('div');
        deletePane.appendChild(deleteBody);

        modal.appendChild(infoPane);
        modal.appendChild(deletePane);
        backdrop.appendChild(modal);

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && backdrop.classList.contains('open')) {
                closeModal();
            }
        });

        document.body.appendChild(backdrop);

        dom.backdrop = backdrop;
        dom.modal = modal;
        dom.tabInfoBtn = tabInfo;
        dom.tabDeleteBtn = tabDelete;
        dom.infoPane = infoPane;
        dom.deletePane = deletePane;
        dom.infoBody = infoBody;
        dom.deleteBody = deleteBody;
    }

    function bindDrawerButton() {
        const btn = document.getElementById('settings-drawer-box');
        if (!btn || btn.dataset.beosSettingsBound === '1') return;
        btn.dataset.beosSettingsBound = '1';
        btn.addEventListener('click', () => openModal('info'));
    }

    function initModal() {
        injectStyles();
        bindDrawerButton();
        if (dom.initialized) return;
        buildModal();
        dom.initialized = true;
    }

    window.addEventListener('beos:vip-changed', (e) => {
        if (!e.detail) return;
        if (typeof e.detail.isVip === 'boolean') state.isVip = e.detail.isVip;
        if (e.detail.vipUntil !== undefined) state.vipUntil = e.detail.vipUntil || null;
        if (typeof e.detail.isSvip === 'boolean') state.isSvip = e.detail.isSvip;
        if (e.detail.svipUntil !== undefined) state.svipUntil = e.detail.svipUntil || null;
        if (e.detail.accountRole) state.accountRole = e.detail.accountRole;
        if (dom.initialized && dom.backdrop && dom.backdrop.classList.contains('open')) {
            renderInfoPane();
            renderDeletePane();
        }
    });

    window.BeosSettingsUI = {
        setUser(user, options = {}) {
            const nextUid = user && user.uid ? user.uid : null;
            if (state.stats.uid !== nextUid) {
                state.stats = {
                    uid: nextUid,
                    loading: false,
                    error: null,
                    loadedAt: 0,
                    count: 0,
                    avgScore: null,
                    totalSeconds: 0,
                };
            }
            state.user = user || null;
            if (typeof options.onSignOut === 'function') state.onSignOut = options.onSignOut;
            initModal();
            if (dom.backdrop && dom.backdrop.classList.contains('open')) {
                renderInfoPane();
                renderDeletePane();
                if (nextUid) loadExamStats(false);
            }
        },
        setAccountState(payload = {}) {
            if (typeof payload.coins === 'number' && Number.isFinite(payload.coins)) state.coins = payload.coins;
            if (typeof payload.isAdmin === 'boolean') state.isAdmin = payload.isAdmin;
            if (typeof payload.isVip === 'boolean') state.isVip = payload.isVip;
            if (payload.vipUntil !== undefined) state.vipUntil = payload.vipUntil || null;
            if (typeof payload.isSvip === 'boolean') state.isSvip = payload.isSvip;
            if (payload.svipUntil !== undefined) state.svipUntil = payload.svipUntil || null;
            if (payload.accountRole) state.accountRole = payload.accountRole;
            if (dom.initialized && dom.backdrop && dom.backdrop.classList.contains('open')) {
                renderInfoPane();
                renderDeletePane();
            }
        },
        open: openModal,
        close: closeModal,
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initModal);
    } else {
        initModal();
    }
})();
