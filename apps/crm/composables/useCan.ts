import type { PermissionKey } from '@gymcrm/schemas';
import { useSessionStore } from '~/stores/session';

/** 前端權限判斷（與 mock provider 的 computeAccess 同源資料，docs/06 §5） */
export function useCan() {
    const session = useSessionStore();
    const can = (perm: PermissionKey | PermissionKey[]): boolean => {
        const perms = session.permissions;
        return Array.isArray(perm) ? perm.some((p) => perms.has(p)) : perms.has(perm);
    };
    return { can };
}
