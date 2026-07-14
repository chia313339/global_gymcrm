import { ApiError, type CoachProfile, type ListQuery, type Paged, type Role, type RoleAssignment, type Staff } from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { applyListQuery, nowIso, uid } from '../util';

export interface StaffWithRoles extends Staff {
    assignments: RoleAssignment[];
}

export interface AssignmentInput {
    roleKey: string;
    scope: 'org' | 'branch';
    branchId?: string;
}

export function createStaffService(engine: MockEngine) {
    const withRoles = (s: Staff): StaffWithRoles => ({
        ...s,
        assignments: engine.all('roleAssignments').filter((a) => a.staffId === s.id),
    });

    /** staff 的可視分店 = 其任一指派的分店（org 指派 → 全部可見） */
    const visibleStaff = (): Staff[] => {
        const vis = engine.visibility('staff.view');
        const all = engine.all('staff');
        if (vis.branches === 'all') return all;
        const set = new Set(vis.branches);
        return all.filter((s) =>
            engine.all('roleAssignments').some((a) => a.staffId === s.id && (a.scope === 'org' || (a.branchId && set.has(a.branchId)))),
        );
    };

    const assertLastOwnerGuard = (staffId: string, nextAssignments?: AssignmentInput[]) => {
        const owners = engine.all('roleAssignments').filter((a) => a.roleKey === 'owner');
        const isOwner = owners.some((a) => a.staffId === staffId);
        if (!isOwner) return;
        const otherOwners = new Set(owners.filter((a) => a.staffId !== staffId).map((a) => a.staffId));
        const keepsOwner = nextAssignments?.some((a) => a.roleKey === 'owner');
        if (otherOwners.size === 0 && !keepsOwner) throw new ApiError('LAST_OWNER');
    };

    return {
        async list(query: ListQuery = {}): Promise<Paged<StaffWithRoles>> {
            await engine.begin();
            const rows = visibleStaff().map(withRoles);
            return applyListQuery(rows, { pageSize: 50, ...query }, ['name', 'email', 'phone']);
        },

        async get(id: string): Promise<StaffWithRoles> {
            await engine.begin();
            engine.assertCan('staff.view');
            return withRoles(engine.byId('staff', id));
        },

        async create(input: { name: string; email: string; phone?: string; custom?: Record<string, unknown>; assignments: AssignmentInput[] }): Promise<StaffWithRoles> {
            await engine.begin();
            engine.assertCan('staff.manage');
            if (!input.assignments?.length) throw new ApiError('VALIDATION_FAILED', 'at least one role', { assignments: ['REQUIRED'] });
            const email = input.email.trim().toLowerCase();
            if (engine.all('staff').some((s) => s.email.toLowerCase() === email)) {
                throw new ApiError('EMAIL_TAKEN', email, { email: ['EMAIL_TAKEN'] });
            }
            const sub = engine.all('subscriptions')[0];
            if (sub && engine.all('staff').filter((s) => s.status !== 'left').length >= sub.limits.staff) {
                throw new ApiError('SUBSCRIPTION_LIMIT_REACHED', 'staff limit');
            }
            const now = nowIso();
            const colors = ['#4361ee', '#805dca', '#00ab55', '#e2a03f', '#e7515a', '#2196f3', '#00bcd4', '#3b3f5c'];
            const staff: Staff = {
                id: uid(),
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                createdBy: engine.currentStaff().id,
                name: input.name,
                email,
                phone: input.phone,
                status: 'invited',
                calendarColor: colors[engine.all('staff').length % colors.length] ?? '#4361ee',
                custom: input.custom ?? {},
            };
            engine.save('staff', staff);
            for (const a of input.assignments) {
                engine.save('roleAssignments', { id: uid(), orgId: staff.orgId, createdAt: now, updatedAt: now, staffId: staff.id, roleKey: a.roleKey, scope: a.scope, branchId: a.branchId });
            }
            return withRoles(staff);
        },

        async update(id: string, patch: Partial<Pick<Staff, 'name' | 'email' | 'phone' | 'custom' | 'avatarAssetId' | 'calendarColor'>>): Promise<StaffWithRoles> {
            await engine.begin();
            engine.assertCan('staff.manage');
            const cur = engine.byId('staff', id);
            if (patch.email) {
                const email = patch.email.trim().toLowerCase();
                if (engine.all('staff').some((s) => s.id !== id && s.email.toLowerCase() === email)) {
                    throw new ApiError('EMAIL_TAKEN', email, { email: ['EMAIL_TAKEN'] });
                }
                patch = { ...patch, email };
            }
            return withRoles(engine.save('staff', { ...cur, ...patch, id, updatedAt: nowIso() }));
        },

        /** 身分指派整批覆寫（docs/07-crm/04；至少一列、最後一位 owner 保護） */
        async setAssignments(staffId: string, assignments: AssignmentInput[]): Promise<StaffWithRoles> {
            await engine.begin();
            engine.assertCan('staff.manage');
            if (!assignments.length) throw new ApiError('VALIDATION_FAILED', 'at least one role', { assignments: ['REQUIRED'] });
            for (const a of assignments) {
                if (a.scope === 'branch' && !a.branchId) throw new ApiError('VALIDATION_FAILED', 'branch required', { branchId: ['REQUIRED'] });
            }
            assertLastOwnerGuard(staffId, assignments);
            const staff = engine.byId('staff', staffId);
            for (const old of engine.all('roleAssignments').filter((a) => a.staffId === staffId)) {
                engine.remove('roleAssignments', old.id);
            }
            const now = nowIso();
            for (const a of assignments) {
                engine.save('roleAssignments', { id: uid(), orgId: staff.orgId, createdAt: now, updatedAt: now, staffId, roleKey: a.roleKey, scope: a.scope, branchId: a.branchId });
            }
            return withRoles(staff);
        },

        async setStatus(id: string, status: Staff['status']): Promise<StaffWithRoles> {
            await engine.begin();
            engine.assertCan('staff.manage');
            if (status === 'suspended' || status === 'left') assertLastOwnerGuard(id);
            const cur = engine.byId('staff', id);
            return withRoles(engine.save('staff', { ...cur, status, updatedAt: nowIso() }));
        },

        /** 本人個人檔案（/me）：不需 staff.manage */
        async updateSelf(patch: Partial<Pick<Staff, 'name' | 'phone' | 'avatarAssetId'>> & { coachProfile?: CoachProfile }): Promise<Staff> {
            await engine.begin();
            const me = engine.currentStaff();
            if (patch.coachProfile && patch.coachProfile.photoAssetIds.length > 5) {
                throw new ApiError('VALIDATION_FAILED', 'max 5 photos', { photoAssetIds: ['MAX_5_PHOTOS'] });
            }
            return engine.save('staff', { ...me, ...patch, id: me.id, email: me.email, updatedAt: nowIso() });
        },

        async me(): Promise<StaffWithRoles> {
            await engine.begin();
            return withRoles(engine.currentStaff());
        },

        /** 有效權限預覽（T-2.8：直接複用 computeAccess，不得兩套邏輯） */
        async effectivePermissions(staffId: string): Promise<{ permissions: string[] }> {
            await engine.begin();
            engine.assertCan('staff.view');
            const access = engine.accessOf(staffId);
            return { permissions: [...access.permissions].sort() };
        },

        async listRoles(): Promise<Role[]> {
            await engine.begin();
            engine.actor();
            return engine.all('roles');
        },
    };
}
