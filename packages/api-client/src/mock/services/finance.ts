import {
    agingBucketOf,
    ApiError,
    type AgingBucket,
    type Installment,
    type LedgerCategory,
    type LedgerEntry,
    type ListQuery,
    type Paged,
} from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { applyListQuery, nowIso, todayStr, uid } from '../util';

export interface LedgerListItem extends LedgerEntry {
    categoryName: string;
    branchName: string;
    studentName?: string;
    contractNo?: string;
}

export interface ReceivableItem extends Installment {
    studentId: string;
    studentName: string;
    contractNo: string;
    branchId: string;
    branchName: string;
    overdueDays: number;
    bucket: AgingBucket;
}

export function createFinanceService(engine: MockEngine) {
    const decorate = (e: LedgerEntry): LedgerListItem => ({
        ...e,
        categoryName: engine.all('ledgerCategories').find((c) => c.id === e.categoryId)?.name ?? '',
        branchName: engine.all('branches').find((b) => b.id === e.branchId)?.name ?? '',
        studentName: e.studentId ? engine.all('students').find((s) => s.id === e.studentId)?.name : undefined,
        contractNo: e.contractId ? engine.all('contracts').find((c) => c.id === e.contractId)?.no : undefined,
    });

    const nextNo = (date: string): string => {
        const ym = date.slice(0, 7).replace('-', '');
        const count = engine.all('ledgerEntries').filter((e) => e.no.startsWith(`L-${ym}`)).length;
        return `L-${ym}${String(count + 1).padStart(3, '0')}`;
    };

    const createEntry = (input: {
        branchId: string;
        date: string;
        kind: 'income' | 'expense';
        categoryId: string;
        amount: number;
        paymentMethod?: string;
        studentId?: string;
        contractId?: string;
        installmentId?: string;
        note?: string;
        refNo?: string;
    }): LedgerEntry => {
        if (input.amount <= 0) throw new ApiError('VALIDATION_FAILED', 'amount > 0', { amount: ['AMOUNT_POSITIVE'] });
        const now = nowIso();
        const row: LedgerEntry = {
            id: uid(),
            orgId: engine.org().id,
            createdAt: now,
            updatedAt: now,
            createdBy: engine.currentStaff().id,
            no: nextNo(input.date),
            branchId: input.branchId,
            date: input.date,
            kind: input.kind,
            categoryId: input.categoryId,
            amount: input.amount,
            paymentMethod: input.paymentMethod ?? 'cash',
            studentId: input.studentId,
            contractId: input.contractId,
            installmentId: input.installmentId,
            note: input.note ?? '',
            refNo: input.refNo ?? '',
            status: 'normal',
        };
        return engine.save('ledgerEntries', row);
    };

    const visibleEntries = (): LedgerEntry[] => engine.scopeByBranch(engine.all('ledgerEntries'), 'finance.view');

    return {
        // ---------- 流水帳 ----------
        async ledger(query: ListQuery = {}): Promise<Paged<LedgerListItem> & { summary: { income: number; expense: number; net: number } }> {
            await engine.begin();
            let rows = visibleEntries();
            if (query.dateFrom) rows = rows.filter((e) => e.date >= query.dateFrom!);
            if (query.dateTo) rows = rows.filter((e) => e.date <= query.dateTo!);
            const decorated = rows.map(decorate);
            const paged = applyListQuery(decorated, { ...query, sort: query.sort ?? 'date:desc' }, ['no', 'note', 'studentName', 'contractNo', 'refNo']);
            // 彙總以「篩選後全集、排除沖銷」計算（docs/07-crm/08）
            const filtered = applyListQuery(decorated, { ...query, page: 1, pageSize: 100000 }, ['no', 'note', 'studentName', 'contractNo', 'refNo']).data;
            const normal = filtered.filter((e) => e.status === 'normal');
            const income = normal.filter((e) => e.kind === 'income').reduce((s, e) => s + e.amount, 0);
            const expense = normal.filter((e) => e.kind === 'expense').reduce((s, e) => s + e.amount, 0);
            return { ...paged, summary: { income, expense, net: income - expense } };
        },

        async record(input: Parameters<typeof createEntry>[0]): Promise<LedgerListItem> {
            await engine.begin();
            engine.assertCan('finance.manage');
            return decorate(createEntry(input));
        },

        /** 沖銷不刪除 🔒（finance.void＋必填原因） */
        async void(id: string, reason: string): Promise<LedgerListItem> {
            await engine.begin();
            engine.assertCan('finance.void');
            if (!reason.trim()) throw new ApiError('VALIDATION_FAILED', 'reason required', { reason: ['REQUIRED'] });
            const cur = engine.byId('ledgerEntries', id);
            if (cur.status === 'voided') throw new ApiError('VALIDATION_FAILED', 'already voided', { status: ['ALREADY_VOIDED'] });
            const now = nowIso();
            // 若為分期收款 → 分期回到 pending（金流事實回退）
            if (cur.installmentId) {
                const ins = engine.byId('installments', cur.installmentId);
                engine.save('installments', { ...ins, status: 'pending', paidAt: undefined, ledgerEntryId: undefined, updatedAt: now });
            }
            return decorate(engine.save('ledgerEntries', { ...cur, status: 'voided', voidedAt: now, voidedBy: engine.currentStaff().id, voidReason: reason, updatedAt: now }));
        },

        async categories(): Promise<LedgerCategory[]> {
            await engine.begin();
            engine.actor();
            return engine.all('ledgerCategories');
        },

        async saveCategory(input: Partial<LedgerCategory> & { name: string; kind: 'income' | 'expense' }): Promise<LedgerCategory> {
            await engine.begin();
            engine.assertCan('admin.access');
            if (input.id) {
                const cur = engine.byId('ledgerCategories', input.id);
                if (cur.system && input.active === false) throw new ApiError('SYSTEM_PROTECTED', cur.name);
                return engine.save('ledgerCategories', { ...cur, name: input.name, active: input.active ?? cur.active, updatedAt: nowIso() });
            }
            const now = nowIso();
            return engine.save('ledgerCategories', {
                id: uid(),
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                name: input.name,
                kind: input.kind,
                system: false,
                active: true,
            });
        },

        // ---------- 應收帳款 ----------
        async receivables(query: { branchId?: string } = {}): Promise<{ items: ReceivableItem[]; buckets: Record<AgingBucket, { amount: number; count: number }> }> {
            await engine.begin();
            engine.assertCan('finance.view');
            const today = todayStr();
            const contracts = new Map(engine.all('contracts').map((c) => [c.id, c]));
            let items: ReceivableItem[] = engine
                .all('installments')
                .filter((i) => i.status === 'pending')
                .map((i) => {
                    const c = contracts.get(i.contractId)!;
                    const overdueDays = Math.max(0, Math.floor((new Date(today).getTime() - new Date(i.dueDate).getTime()) / 86400000));
                    return {
                        ...i,
                        studentId: c.studentId,
                        studentName: engine.all('students').find((s) => s.id === c.studentId)?.name ?? '',
                        contractNo: c.no,
                        branchId: c.branchId,
                        branchName: engine.all('branches').find((b) => b.id === c.branchId)?.name ?? '',
                        overdueDays,
                        bucket: agingBucketOf(i.dueDate, today),
                    };
                });
            items = engine.scopeByBranch(items, 'finance.view');
            if (query.branchId) items = items.filter((i) => i.branchId === query.branchId);
            items.sort((a, b) => b.overdueDays - a.overdueDays || a.dueDate.localeCompare(b.dueDate));
            const buckets = { not_due: { amount: 0, count: 0 }, d1_30: { amount: 0, count: 0 }, d31_60: { amount: 0, count: 0 }, d61_90: { amount: 0, count: 0 }, d90_plus: { amount: 0, count: 0 } };
            for (const i of items) {
                buckets[i.bucket].amount += i.amount;
                buckets[i.bucket].count++;
            }
            return { items, buckets };
        },

        /**
         * 收款（原子性：installment + ledger 一起成立；部分收款拆出新期）
         */
        async payInstallment(installmentId: string, input: { amount?: number; date?: string; paymentMethod?: string; note?: string }): Promise<{ installment: Installment; entry: LedgerListItem }> {
            await engine.begin();
            engine.assertCan('finance.manage');
            const ins = engine.byId('installments', installmentId);
            if (ins.status !== 'pending') throw new ApiError('VALIDATION_FAILED', 'not pending', { status: ['NOT_PENDING'] });
            const contract = engine.byId('contracts', ins.contractId);
            const amount = input.amount ?? ins.amount;
            if (amount <= 0 || amount > ins.amount) throw new ApiError('VALIDATION_FAILED', 'invalid amount', { amount: ['INVALID_AMOUNT'] });
            const date = input.date ?? todayStr();
            const now = nowIso();

            const entry = createEntry({
                branchId: contract.branchId,
                date,
                kind: 'income',
                categoryId: engine.all('ledgerCategories').find((c) => c.system && c.kind === 'income')?.id ?? engine.all('ledgerCategories')[0]?.id ?? '',
                amount,
                paymentMethod: input.paymentMethod,
                studentId: contract.studentId,
                contractId: contract.id,
                installmentId: ins.id,
                note: input.note ?? `${contract.no} 第 ${ins.seq} 期`,
            });

            const paid: Installment = { ...ins, amount, status: 'paid', paidAt: `${date}T00:00:00.000Z`, ledgerEntryId: entry.id, updatedAt: now };
            engine.save('installments', paid);

            // 部分收款 → 差額成為新 pending 期（到期日沿用）
            if (amount < ins.amount) {
                engine.save('installments', {
                    id: uid(),
                    orgId: ins.orgId,
                    createdAt: now,
                    updatedAt: now,
                    contractId: ins.contractId,
                    seq: ins.seq,
                    dueDate: ins.dueDate,
                    amount: ins.amount - amount,
                    status: 'pending',
                    note: `第 ${ins.seq} 期部分收款餘額`,
                });
            }
            return { installment: paid, entry: decorate(entry) };
        },

        async waiveInstallment(installmentId: string, reason: string): Promise<Installment> {
            await engine.begin();
            engine.assertCan('finance.void');
            if (!reason.trim()) throw new ApiError('VALIDATION_FAILED', 'reason required', { reason: ['REQUIRED'] });
            const ins = engine.byId('installments', installmentId);
            if (ins.status !== 'pending') throw new ApiError('VALIDATION_FAILED', 'not pending', { status: ['NOT_PENDING'] });
            return engine.save('installments', { ...ins, status: 'waived', note: `${ins.note} [減免] ${reason}`.trim(), updatedAt: nowIso() });
        },

        // ---------- 報表 ----------
        async monthlyReport(months = 6): Promise<{
            rows: { month: string; branchId: string; branchName: string; income: number; expense: number; net: number; newContractAmount: number }[];
            categoryBreakdown: { categoryId: string; name: string; kind: string; amount: number }[];
        }> {
            await engine.begin();
            engine.assertCan('finance.view');
            const entries = visibleEntries().filter((e) => e.status === 'normal');
            const contracts = engine.scopeByBranch(engine.all('contracts'), 'finance.view');
            const rows: { month: string; branchId: string; branchName: string; income: number; expense: number; net: number; newContractAmount: number }[] = [];
            const branches = engine.all('branches');
            const now = new Date();
            for (let m = months - 1; m >= 0; m--) {
                const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
                const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                for (const br of branches) {
                    const inMonth = entries.filter((e) => e.branchId === br.id && e.date.startsWith(month));
                    const income = inMonth.filter((e) => e.kind === 'income').reduce((s, e) => s + e.amount, 0);
                    const expense = inMonth.filter((e) => e.kind === 'expense').reduce((s, e) => s + e.amount, 0);
                    const newContractAmount = contracts
                        .filter((c) => c.branchId === br.id && c.status !== 'draft' && (c.signedAt ?? '').startsWith(month))
                        .reduce((s, c) => s + c.price - c.discount, 0);
                    if (income || expense || newContractAmount) {
                        rows.push({ month, branchId: br.id, branchName: br.name, income, expense, net: income - expense, newContractAmount });
                    }
                }
            }
            const catAgg = new Map<string, number>();
            for (const e of entries) catAgg.set(e.categoryId, (catAgg.get(e.categoryId) ?? 0) + e.amount);
            const categoryBreakdown = [...catAgg.entries()].map(([categoryId, amount]) => {
                const cat = engine.all('ledgerCategories').find((c) => c.id === categoryId);
                return { categoryId, name: cat?.name ?? '', kind: cat?.kind ?? 'income', amount };
            });
            return { rows, categoryBreakdown };
        },
    };
}
