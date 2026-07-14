import type { Actor, StudentSession } from '@gymcrm/api-client';
import { defineStore } from 'pinia';

const KEY = 'gymhub.session';
const VIEW_KEY = 'gymhub.viewAs';

interface State {
    session: StudentSession | null;
    viewAsStudentId: string | null;
    ready: boolean;
}

/** HUB 學生 session（docs/06 §1）。支援 view-as：以被授權對象視角唯讀檢視。 */
export const useSessionStore = defineStore('session', {
    state: (): State => ({ session: null, viewAsStudentId: null, ready: false }),
    getters: {
        isAuthed: (s) => !!s.session,
        actor: (s): Actor | null => (s.session ? { type: 'student', id: s.session.studentId, viewAsStudentId: s.viewAsStudentId ?? undefined } : null),
        isViewingOther: (s) => !!s.viewAsStudentId && s.viewAsStudentId !== s.session?.studentId,
    },
    actions: {
        set(session: StudentSession) {
            this.session = session;
            if (import.meta.client) localStorage.setItem(KEY, JSON.stringify({ studentId: session.studentId }));
        },
        setViewAs(studentId: string | null) {
            this.viewAsStudentId = studentId;
            if (import.meta.client) {
                if (studentId) localStorage.setItem(VIEW_KEY, studentId);
                else localStorage.removeItem(VIEW_KEY);
            }
        },
        clear() {
            this.session = null;
            this.viewAsStudentId = null;
            if (import.meta.client) {
                localStorage.removeItem(KEY);
                localStorage.removeItem(VIEW_KEY);
            }
        },
        persistedStudentId(): string | null {
            if (!import.meta.client) return null;
            try {
                const raw = localStorage.getItem(KEY);
                if (raw) this.viewAsStudentId = localStorage.getItem(VIEW_KEY);
                return raw ? (JSON.parse(raw).studentId as string) : null;
            } catch {
                return null;
            }
        },
    },
});
