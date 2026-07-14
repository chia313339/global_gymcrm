import { ApiError, PERMISSION_CATALOG, type PermissionKey, type Role, type ScopeLevel } from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { nowIso, uid } from '../util';

export function createRoleService(engine: MockEngine) {
    return {
        async list(): Promise<Role[]> {
            await engine.begin();
            engine.actor();
            return engine.all('roles');
        },

        catalog(): typeof PERMISSION_CATALOG {
            return PERMISSION_CATALOG;
        },

        /** 受影響員工數（存檔前預覽，docs/07-crm/11） */
        async affectedCount(roleKey: string): Promise<{ count: number; names: string[] }> {
            await engine.begin();
            engine.assertCan('admin.roles');
            const staffIds = [...new Set(engine.all('roleAssignments').filter((a) => a.roleKey === roleKey).map((a) => a.staffId))];
            const names = staffIds.map((id) => engine.all('staff').find((s) => s.id === id)?.name ?? id);
            return { count: staffIds.length, names };
        },

        async save(input: { id?: string; key?: string; name: string; permissions: PermissionKey[]; scopeLevel: ScopeLevel }): Promise<Role> {
            await engine.begin();
            engine.assertCan('admin.roles');
            const now = nowIso();
            if (input.id) {
                const cur = engine.byId('roles', input.id);
                if (cur.key === 'owner') throw new ApiError('SYSTEM_PROTECTED', 'owner role is read-only');
                if (cur.system && !cur.editable) throw new ApiError('SYSTEM_PROTECTED', cur.key);
                // 系統角色可微調權限，但 key/scopeLevel 鎖定
                const next: Role = {
                    ...cur,
                    name: input.name,
                    permissions: input.permissions,
                    scopeLevel: cur.system ? cur.scopeLevel : input.scopeLevel,
                    updatedAt: now,
                };
                return engine.save('roles', next);
            }
            const key = (input.key ?? input.name).trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
            if (!key) throw new ApiError('VALIDATION_FAILED', 'key required', { key: ['REQUIRED'] });
            if (engine.all('roles').some((r) => r.key === key)) throw new ApiError('VALIDATION_FAILED', 'key taken', { key: ['KEY_TAKEN'] });
            const role: Role = {
                id: uid(),
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                createdBy: engine.currentStaff().id,
                key,
                name: input.name,
                system: false,
                editable: true,
                scopeLevel: input.scopeLevel,
                permissions: input.permissions,
            };
            return engine.save('roles', role);
        },

        async delete(id: string): Promise<void> {
            await engine.begin();
            engine.assertCan('admin.roles');
            const role = engine.byId('roles', id);
            if (role.system) throw new ApiError('SYSTEM_PROTECTED', role.key);
            const assigned = engine.all('roleAssignments').filter((a) => a.roleKey === role.key);
            if (assigned.length) {
                throw new ApiError('VALIDATION_FAILED', `role in use by ${assigned.length}`, { role: ['ROLE_IN_USE'] });
            }
            engine.remove('roles', id);
        },
    };
}
