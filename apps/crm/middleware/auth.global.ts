import type { PermissionKey } from '@gymcrm/schemas';
import { useSessionStore } from '~/stores/session';

/** 全域守衛：未登入導向登入頁；頁面可宣告 meta.permission 做權限卡點（docs/06 §5） */
export default defineNuxtRouteMiddleware(async (to) => {
    if (!import.meta.client) return; // SPA：僅客戶端執行
    const session = useSessionStore();
    const api = useNuxtApp().$api as ReturnType<typeof useApi>;

    // 首次載入：嘗試從 localStorage 還原 session（順便刷新權限）
    if (!session.ready) {
        const staffId = session.persistedStaffId();
        if (staffId) {
            try {
                session.set(await api.auth.resumeStaff(staffId));
            } catch {
                session.clear();
            }
        }
        session.ready = true;
    }

    const isPublic = to.meta.public === true;
    if (!session.isAuthed && !isPublic) {
        return navigateTo({ path: '/auth/login', query: to.fullPath !== '/' ? { redirect: to.fullPath } : undefined });
    }
    if (session.isAuthed && to.path === '/auth/login') {
        return navigateTo('/');
    }

    const required = to.meta.permission as PermissionKey | undefined;
    if (required && !session.permissions.has(required)) {
        return navigateTo('/403');
    }
});
