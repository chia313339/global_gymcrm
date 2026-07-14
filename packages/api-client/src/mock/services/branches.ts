import { ApiError, type Branch, type ListQuery, type Paged, type RoomResource, type WeekHours } from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { applyListQuery, nowIso, uid } from '../util';

export interface BranchCreateInput {
    name: string;
    code?: string;
    phone?: string;
    address?: string;
    businessHours?: WeekHours;
    extraManagerIds?: string[];
    custom?: Record<string, unknown>;
}

const DEFAULT_HOURS: WeekHours = {
    mon: [{ open: '07:00', close: '22:00' }],
    tue: [{ open: '07:00', close: '22:00' }],
    wed: [{ open: '07:00', close: '22:00' }],
    thu: [{ open: '07:00', close: '22:00' }],
    fri: [{ open: '07:00', close: '22:00' }],
    sat: [{ open: '09:00', close: '18:00' }],
    sun: [{ open: '09:00', close: '18:00' }],
};

export function createBranchService(engine: MockEngine) {
    return {
        /** 一般查詢：任何登入員工可見「被指派範圍內」的分店（表單下拉共用；模組頁另有 branches.view 卡點） */
        async list(query: ListQuery = {}): Promise<Paged<Branch>> {
            await engine.begin();
            const assigned = engine.assignedBranches();
            let rows = engine.all('branches');
            if (assigned !== 'all') {
                const set = new Set(assigned);
                rows = rows.filter((b) => set.has(b.id));
            }
            return applyListQuery(rows, { pageSize: 100, ...query }, ['name', 'code', 'address']);
        },

        async get(id: string): Promise<Branch> {
            await engine.begin();
            const assigned = engine.assignedBranches();
            const row = engine.all('branches').find((b) => b.id === id && (assigned === 'all' || assigned.includes(b.id)));
            if (!row) throw new ApiError('NOT_FOUND', `branches/${id}`);
            return row;
        },

        /** 建立分店：建立者自動成為店長（docs/07-crm/02）；檢查訂閱分店上限 */
        async create(input: BranchCreateInput): Promise<Branch> {
            await engine.begin();
            engine.assertCan('branches.manage');
            const sub = engine.all('subscriptions')[0];
            const activeCount = engine.all('branches').filter((b) => b.active).length;
            if (sub && activeCount >= sub.limits.branches) {
                throw new ApiError('SUBSCRIPTION_LIMIT_REACHED', `branches limit ${sub.limits.branches}`);
            }
            const creator = engine.currentStaff();
            const now = nowIso();
            const branch: Branch = {
                id: uid(),
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                createdBy: creator.id,
                name: input.name,
                code: input.code ?? '',
                managerStaffIds: [creator.id, ...(input.extraManagerIds ?? []).filter((x) => x !== creator.id)],
                phone: input.phone,
                address: input.address,
                businessHours: input.businessHours ?? DEFAULT_HOURS,
                active: true,
                custom: input.custom ?? {},
            };
            engine.save('branches', branch);
            // 建立者的 branch_manager 指派
            engine.save('roleAssignments', {
                id: uid(),
                orgId: branch.orgId,
                createdAt: now,
                updatedAt: now,
                createdBy: creator.id,
                staffId: creator.id,
                roleKey: 'branch_manager',
                scope: 'branch',
                branchId: branch.id,
            });
            for (const extra of input.extraManagerIds ?? []) {
                if (extra === creator.id) continue;
                engine.save('roleAssignments', {
                    id: uid(),
                    orgId: branch.orgId,
                    createdAt: now,
                    updatedAt: now,
                    createdBy: creator.id,
                    staffId: extra,
                    roleKey: 'branch_manager',
                    scope: 'branch',
                    branchId: branch.id,
                });
            }
            return branch;
        },

        async update(id: string, patch: Partial<Branch>): Promise<Branch> {
            await engine.begin();
            engine.assertCan('branches.manage');
            const cur = engine.byId('branches', id);
            // 店長至少一位（docs/07-crm/02）
            if (patch.managerStaffIds && patch.managerStaffIds.length === 0) {
                throw new ApiError('LAST_BRANCH_MANAGER');
            }
            const next = { ...cur, ...patch, id, updatedAt: nowIso() };
            engine.save('branches', next);
            // 店長異動 → 同步 branch_manager 指派
            if (patch.managerStaffIds) {
                const assignments = engine.all('roleAssignments').filter((a) => a.roleKey === 'branch_manager' && a.branchId === id);
                for (const a of assignments) {
                    if (!patch.managerStaffIds.includes(a.staffId)) engine.remove('roleAssignments', a.id);
                }
                const now = nowIso();
                for (const staffId of patch.managerStaffIds) {
                    if (!assignments.some((a) => a.staffId === staffId)) {
                        engine.save('roleAssignments', {
                            id: uid(),
                            orgId: cur.orgId,
                            createdAt: now,
                            updatedAt: now,
                            staffId,
                            roleKey: 'branch_manager',
                            scope: 'branch',
                            branchId: id,
                        });
                    }
                }
            }
            return next;
        },

        async setActive(id: string, active: boolean): Promise<Branch> {
            await engine.begin();
            engine.assertCan('branches.manage');
            const cur = engine.byId('branches', id);
            const next = { ...cur, active, updatedAt: nowIso() };
            return engine.save('branches', next);
        },

        // ---------- 場地資源 ----------
        async listRooms(branchId: string): Promise<RoomResource[]> {
            await engine.begin();
            engine.actor();
            return engine.all('rooms').filter((r) => r.branchId === branchId);
        },

        async saveRoom(room: Partial<RoomResource> & { branchId: string; name: string }): Promise<RoomResource> {
            await engine.begin();
            engine.assertCan('branches.manage');
            const now = nowIso();
            const row: RoomResource = {
                id: room.id ?? uid(),
                orgId: engine.org().id,
                createdAt: room.createdAt ?? now,
                updatedAt: now,
                branchId: room.branchId,
                name: room.name,
                capacity: room.capacity ?? 1,
                color: room.color ?? '#4361ee',
                active: room.active ?? true,
            };
            return engine.save('rooms', row);
        },
    };
}
