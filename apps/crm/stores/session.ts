import type { Actor, StaffSession } from '@gymcrm/api-client';
import { defineStore } from 'pinia';

const KEY = 'gymcrm.session';

interface State {
    session: StaffSession | null;
    ready: boolean;
}

/** CRM 員工 session（docs/06 §1）。actor 提供給 api-client 做 RBAC。 */
export const useSessionStore = defineStore('session', {
    state: (): State => ({ session: null, ready: false }),
    getters: {
        isAuthed: (s) => !!s.session,
        actor: (s): Actor | null => (s.session ? { type: 'staff', id: s.session.staffId } : null),
        permissions: (s) => new Set(s.session?.permissions ?? []),
    },
    actions: {
        set(session: StaffSession) {
            this.session = session;
            if (import.meta.client) localStorage.setItem(KEY, JSON.stringify({ staffId: session.staffId }));
        },
        clear() {
            this.session = null;
            if (import.meta.client) localStorage.removeItem(KEY);
        },
        /** 讀 localStorage 的 staffId，用 auth.resumeStaff 還原並刷新權限 */
        persistedStaffId(): string | null {
            if (!import.meta.client) return null;
            try {
                const raw = localStorage.getItem(KEY);
                return raw ? (JSON.parse(raw).staffId as string) : null;
            } catch {
                return null;
            }
        },
    },
});
