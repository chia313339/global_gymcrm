import { useSessionStore } from '~/stores/session';

/** HUB 守衛：未登入導向 OTP 登入頁 */
export default defineNuxtRouteMiddleware(async (to) => {
    if (!import.meta.client) return;
    const session = useSessionStore();
    const api = useNuxtApp().$api as ReturnType<typeof useApi>;

    if (!session.ready) {
        const studentId = session.persistedStudentId();
        if (studentId) {
            try {
                session.set(await api.auth.resumeStudent(studentId));
            } catch {
                session.clear();
            }
        }
        session.ready = true;
    }

    const isPublic = to.meta.public === true;
    if (!session.isAuthed && !isPublic) {
        return navigateTo('/auth/signin');
    }
    if (session.isAuthed && to.path === '/auth/signin') {
        return navigateTo('/');
    }
});
