import {
    ApiError,
    remainingSessions,
    type HealthRecord,
    type ListQuery,
    type Paged,
    type Student,
} from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { applyListQuery, nowIso, todayStr, uid } from '../util';

/** 列表聚合欄位由 provider 計算輸出（docs/07-crm/03） */
export interface StudentListItem extends Student {
    remainingSessions: number;
    lastSessionAt?: string;
    nextSessionAt?: string;
    churnRisk: boolean;
}

export function createStudentService(engine: MockEngine) {
    /** coach（own 層級）只看得到自己名下學生（docs/06 §3） */
    const visibleStudents = (): Student[] => {
        const vis = engine.visibility('students.view');
        let rows = engine.all('students');
        if (vis.branches !== 'all') {
            const set = new Set(vis.branches);
            rows = rows.filter((s) => set.has(s.primaryBranchId));
        }
        if (vis.ownOnly) {
            rows = rows.filter(
                (s) =>
                    s.coachIds.includes(vis.staffId) ||
                    engine.all('bookings').some((b) => b.coachId === vis.staffId && b.studentIds.includes(s.id)),
            );
        }
        return rows;
    };

    const decorate = (s: Student): StudentListItem => {
        const contracts = engine.all('contracts').filter((c) => c.studentId === s.id && c.status === 'active');
        const remaining = contracts.reduce((sum, c) => sum + remainingSessions(c), 0);
        const bookings = engine.all('bookings').filter((b) => b.studentIds.includes(s.id));
        const completed = bookings.filter((b) => b.status === 'completed').sort((a, b) => b.startAt.localeCompare(a.startAt));
        const upcoming = bookings.filter((b) => b.status === 'scheduled' && b.startAt >= new Date().toISOString()).sort((a, b) => a.startAt.localeCompare(b.startAt));
        const last = completed[0]?.startAt;
        const churnRisk = s.status === 'active' && (!last || new Date(last).getTime() < Date.now() - 30 * 86400000);
        return { ...s, remainingSessions: remaining, lastSessionAt: last, nextSessionAt: upcoming[0]?.startAt, churnRisk };
    };

    const assertEmailFree = (email: string, exceptId?: string) => {
        const normalized = email.trim().toLowerCase();
        const dup = engine.all('students').find((s) => s.id !== exceptId && s.email.toLowerCase() === normalized);
        if (dup) throw new ApiError('EMAIL_TAKEN', normalized, { email: ['EMAIL_TAKEN'] });
        return normalized;
    };

    return {
        async list(query: ListQuery = {}): Promise<Paged<StudentListItem>> {
            await engine.begin();
            const includeArchived = query.filters?.archived === 'true';
            let rows = visibleStudents();
            if (!includeArchived) rows = rows.filter((s) => !s.archived);
            const { archived: _a, ...filters } = query.filters ?? {};
            const decorated = rows.map(decorate);
            return applyListQuery(decorated, { ...query, filters }, ['name', 'email', 'phone']);
        },

        async get(id: string): Promise<StudentListItem> {
            await engine.begin();
            const row = visibleStudents().find((s) => s.id === id);
            if (!row) throw new ApiError('NOT_FOUND', `students/${id}`);
            return decorate(row);
        },

        async create(input: Partial<Student> & { name: string; email: string; primaryBranchId: string }): Promise<Student> {
            await engine.begin();
            engine.assertCan('students.manage');
            const email = assertEmailFree(input.email);
            const sub = engine.all('subscriptions')[0];
            if (sub && engine.all('students').filter((s) => !s.archived).length >= sub.limits.students) {
                throw new ApiError('SUBSCRIPTION_LIMIT_REACHED', 'students limit');
            }
            const now = nowIso();
            const student: Student = {
                id: uid(),
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                createdBy: engine.currentStaff().id,
                name: input.name,
                email,
                phone: input.phone,
                gender: input.gender,
                birthday: input.birthday,
                primaryBranchId: input.primaryBranchId,
                status: input.status ?? 'trial',
                tags: input.tags ?? [],
                coachIds: input.coachIds ?? [],
                healthProfile: input.healthProfile ?? { goals: [], injuries: [], conditions: [], emergencyContact: { name: '', phone: '', relation: '' }, trainingNotes: '' },
                hubStatus: 'not_invited',
                note: input.note ?? '',
                archived: false,
                custom: input.custom ?? {},
            };
            return engine.save('students', student);
        },

        async update(id: string, patch: Partial<Student>): Promise<Student> {
            await engine.begin();
            engine.assertCan('students.manage');
            const cur = engine.byId('students', id);
            if (patch.email) patch = { ...patch, email: assertEmailFree(patch.email, id) };
            return engine.save('students', { ...cur, ...patch, id, updatedAt: nowIso() });
        },

        /** 封存（軟刪）：有有效合約者擋下（docs/07-crm/03） */
        async archive(id: string): Promise<void> {
            await engine.begin();
            engine.assertCan('students.manage');
            const cur = engine.byId('students', id);
            const hasActive = engine.all('contracts').some((c) => c.studentId === id && c.status === 'active');
            if (hasActive) throw new ApiError('HAS_ACTIVE_CONTRACTS');
            engine.save('students', { ...cur, archived: true, updatedAt: nowIso() });
        },

        /** HUB 邀請（demo：直接開通） */
        async inviteToHub(id: string): Promise<Student> {
            await engine.begin();
            engine.assertCan('students.manage');
            const cur = engine.byId('students', id);
            return engine.save('students', { ...cur, hubStatus: 'activated', updatedAt: nowIso() });
        },

        // ---------- 體測 ----------
        async healthRecords(studentId: string): Promise<HealthRecord[]> {
            await engine.begin();
            engine.assertCan('students.view');
            return engine
                .all('healthRecords')
                .filter((r) => r.studentId === studentId)
                .sort((a, b) => a.date.localeCompare(b.date));
        },

        async addHealthRecord(input: Omit<HealthRecord, 'id' | 'orgId' | 'createdAt' | 'updatedAt' | 'createdBy'>): Promise<HealthRecord> {
            await engine.begin();
            engine.assertCan('students.manage');
            const now = nowIso();
            const row: HealthRecord = {
                ...input,
                id: uid(),
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                createdBy: engine.currentStaff().id,
                date: input.date || todayStr(),
                measuredBy: input.measuredBy ?? engine.currentStaff().id,
            };
            return engine.save('healthRecords', row);
        },
    };
}
