import {
    ApiError,
    remainingSessions,
    type Contract,
    type ContractTemplate,
    type CourseType,
    type Installment,
    type ListQuery,
    type Paged,
} from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { applyListQuery, nowIso, todayStr, uid } from '../util';

export interface ContractListItem extends Contract {
    studentName: string;
    coachName?: string;
    courseTypeName: string;
    remainingSessions: number;
    installmentsPaid: number;
    installmentsTotal: number;
    hasOverdue: boolean;
}

export interface ContractCreateInput {
    templateId?: string;
    studentId: string;
    branchId: string;
    courseTypeId: string;
    coachId?: string;
    totalSessions: number;
    bonusSessions?: number;
    price: number;
    discount?: number;
    startDate: string;
    endDate?: string;
    installments: { dueDate: string; amount: number }[];
    note?: string;
    custom?: Record<string, unknown>;
    asDraft?: boolean;
}

/** 狀態機合法轉移（docs/07-crm/05 🔒） */
const TRANSITIONS: Record<string, { to: Contract['status']; permission?: 'contracts.void' }[]> = {
    draft: [{ to: 'active' }],
    active: [{ to: 'terminated', permission: 'contracts.void' }, { to: 'expired' }, { to: 'completed' }],
    expired: [{ to: 'active' }],
    completed: [],
    terminated: [],
};

export function createContractService(engine: MockEngine) {
    const decorate = (c: Contract): ContractListItem => {
        const ins = engine.all('installments').filter((i) => i.contractId === c.id);
        const today = todayStr();
        return {
            ...c,
            studentName: engine.all('students').find((s) => s.id === c.studentId)?.name ?? '',
            coachName: engine.all('staff').find((s) => s.id === c.coachId)?.name,
            courseTypeName: engine.all('courseTypes').find((x) => x.id === c.courseTypeId)?.name ?? '',
            remainingSessions: remainingSessions(c),
            installmentsPaid: ins.filter((i) => i.status === 'paid').length,
            installmentsTotal: ins.length,
            hasOverdue: ins.some((i) => i.status === 'pending' && i.dueDate < today),
        };
    };

    const visible = (): Contract[] => {
        const vis = engine.visibility('contracts.view');
        let rows = engine.all('contracts');
        if (vis.branches !== 'all') {
            const set = new Set(vis.branches);
            rows = rows.filter((c) => set.has(c.branchId));
        }
        if (vis.ownOnly) rows = rows.filter((c) => c.coachId === vis.staffId);
        return rows;
    };

    return {
        async list(query: ListQuery = {}): Promise<Paged<ContractListItem>> {
            await engine.begin();
            let rows = visible().map(decorate);
            const f = { ...(query.filters ?? {}) };
            if (f.lowRemaining) {
                const n = Number(f.lowRemaining);
                rows = rows.filter((c) => c.status === 'active' && c.remainingSessions <= n);
                delete f.lowRemaining;
            }
            if (f.expiring) {
                const days = Number(f.expiring);
                const limit = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
                rows = rows.filter((c) => c.status === 'active' && c.endDate && c.endDate <= limit);
                delete f.expiring;
            }
            if (f.overdue === 'true') {
                rows = rows.filter((c) => c.hasOverdue);
                delete f.overdue;
            }
            return applyListQuery(rows, { ...query, filters: f, sort: query.sort ?? 'startDate:desc' }, ['no', 'studentName', 'coachName']);
        },

        async get(id: string): Promise<ContractListItem> {
            await engine.begin();
            const row = visible().find((c) => c.id === id);
            if (!row) throw new ApiError('NOT_FOUND', `contracts/${id}`);
            return decorate(row);
        },

        async byStudent(studentId: string): Promise<ContractListItem[]> {
            await engine.begin();
            return visible()
                .filter((c) => c.studentId === studentId)
                .sort((a, b) => b.startDate.localeCompare(a.startDate))
                .map(decorate);
        },

        async create(input: ContractCreateInput): Promise<ContractListItem> {
            await engine.begin();
            engine.assertCan('contracts.manage');
            const sum = input.installments.reduce((s, i) => s + i.amount, 0);
            const expected = input.price - (input.discount ?? 0);
            if (sum !== expected) {
                throw new ApiError('VALIDATION_FAILED', `installments sum ${sum} != ${expected}`, { installments: ['SUM_MISMATCH'] });
            }
            if (input.installments.some((i) => i.amount <= 0)) {
                throw new ApiError('VALIDATION_FAILED', 'installment amount', { installments: ['AMOUNT_POSITIVE'] });
            }
            engine.byId('students', input.studentId);
            const now = nowIso();
            const year = input.startDate.slice(0, 4);
            const seq = engine.all('contracts').length + 1;
            const contract: Contract = {
                id: uid(),
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                createdBy: engine.currentStaff().id,
                no: `C-${year}${String(seq).padStart(4, '0')}`,
                templateId: input.templateId,
                studentId: input.studentId,
                branchId: input.branchId,
                courseTypeId: input.courseTypeId,
                coachId: input.coachId,
                totalSessions: input.totalSessions,
                bonusSessions: input.bonusSessions ?? 0,
                usedSessions: 0,
                price: input.price,
                discount: input.discount ?? 0,
                signedAt: input.asDraft ? undefined : now,
                startDate: input.startDate,
                endDate: input.endDate,
                status: input.asDraft ? 'draft' : 'active',
                statusHistory: input.asDraft ? [] : [{ from: 'draft', to: 'active', at: now, by: engine.currentStaff().id }],
                fileAssetIds: [],
                note: input.note ?? '',
                custom: input.custom ?? {},
            };
            engine.save('contracts', contract);
            input.installments.forEach((i, idx) => {
                engine.save('installments', {
                    id: uid(),
                    orgId: contract.orgId,
                    createdAt: now,
                    updatedAt: now,
                    contractId: contract.id,
                    seq: idx + 1,
                    dueDate: i.dueDate,
                    amount: i.amount,
                    status: 'pending',
                    note: '',
                });
            });
            // 學生-教練配對同步
            if (input.coachId) {
                const student = engine.byId('students', input.studentId);
                if (!student.coachIds.includes(input.coachId)) {
                    engine.save('students', { ...student, coachIds: [...student.coachIds, input.coachId], updatedAt: now });
                }
            }
            return decorate(contract);
        },

        async update(id: string, patch: Partial<Pick<Contract, 'coachId' | 'endDate' | 'note' | 'custom' | 'fileAssetIds'>>): Promise<ContractListItem> {
            await engine.begin();
            engine.assertCan('contracts.manage');
            const cur = engine.byId('contracts', id);
            return decorate(engine.save('contracts', { ...cur, ...patch, id, updatedAt: nowIso() }));
        },

        /** 狀態流轉（權限與合法路徑檢查；terminated 需原因） */
        async transition(id: string, to: Contract['status'], reason?: string): Promise<ContractListItem> {
            await engine.begin();
            const cur = engine.byId('contracts', id);
            const allowed = TRANSITIONS[cur.status]?.find((t) => t.to === to);
            if (!allowed) throw new ApiError('VALIDATION_FAILED', `${cur.status} -> ${to}`, { status: ['INVALID_TRANSITION'] });
            engine.assertCan(allowed.permission ?? 'contracts.manage');
            if (to === 'terminated' && !reason?.trim()) {
                throw new ApiError('VALIDATION_FAILED', 'reason required', { reason: ['REQUIRED'] });
            }
            const now = nowIso();
            const next: Contract = {
                ...cur,
                status: to,
                signedAt: cur.status === 'draft' && to === 'active' ? now : cur.signedAt,
                statusHistory: [...cur.statusHistory, { from: cur.status, to, at: now, by: engine.currentStaff().id, reason }],
                updatedAt: now,
            };
            return decorate(engine.save('contracts', next));
        },

        async deleteDraft(id: string): Promise<void> {
            await engine.begin();
            engine.assertCan('contracts.manage');
            const cur = engine.byId('contracts', id);
            if (cur.status !== 'draft') throw new ApiError('VALIDATION_FAILED', 'only draft', { status: ['ONLY_DRAFT'] });
            for (const i of engine.all('installments').filter((x) => x.contractId === id)) engine.remove('installments', i.id);
            engine.remove('contracts', id);
        },

        // ---------- 分期 ----------
        async installments(contractId: string): Promise<Installment[]> {
            await engine.begin();
            engine.assertCan('contracts.view');
            return engine
                .all('installments')
                .filter((i) => i.contractId === contractId)
                .sort((a, b) => a.seq - b.seq);
        },

        // ---------- 範本 / 課程類型 ----------
        async templates(): Promise<ContractTemplate[]> {
            await engine.begin();
            engine.actor();
            return engine.all('contractTemplates');
        },

        async saveTemplate(input: Partial<ContractTemplate> & { name: string }): Promise<ContractTemplate> {
            await engine.begin();
            engine.assertCan('admin.access');
            const now = nowIso();
            const row: ContractTemplate = {
                id: input.id ?? uid(),
                orgId: engine.org().id,
                createdAt: input.createdAt ?? now,
                updatedAt: now,
                name: input.name,
                courseTypeIds: input.courseTypeIds ?? [],
                fieldRequirements: input.fieldRequirements ?? [],
                defaultInstallments: input.defaultInstallments ?? 1,
                termsText: input.termsText ?? '',
                active: input.active ?? true,
            };
            return engine.save('contractTemplates', row);
        },

        async courseTypes(): Promise<CourseType[]> {
            await engine.begin();
            engine.actor();
            return engine.all('courseTypes');
        },

        async saveCourseType(input: Partial<CourseType> & { name: string }): Promise<CourseType> {
            await engine.begin();
            engine.assertCan('admin.access');
            const now = nowIso();
            const row: CourseType = {
                id: input.id ?? uid(),
                orgId: engine.org().id,
                createdAt: input.createdAt ?? now,
                updatedAt: now,
                name: input.name,
                durationMin: input.durationMin ?? 60,
                sessionCost: input.sessionCost ?? 1,
                color: input.color ?? '#4361ee',
                branchIds: input.branchIds ?? [],
                active: input.active ?? true,
            };
            return engine.save('courseTypes', row);
        },
    };
}
