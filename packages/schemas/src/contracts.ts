import { z } from 'zod';
import { baseEntity } from './common';

export const courseTypeSchema = z.object({
    ...baseEntity,
    name: z.string().min(1),
    durationMin: z.number().int().positive().default(60),
    sessionCost: z.number().int().min(0).default(1), // 每次完課扣堂數；體驗課 = 0
    color: z.string().default('#4361ee'),
    branchIds: z.array(z.string()).default([]), // 空 = 全部分店
    active: z.boolean().default(true),
});
export type CourseType = z.infer<typeof courseTypeSchema>;

export const contractTemplateSchema = z.object({
    ...baseEntity,
    name: z.string().min(1),
    courseTypeIds: z.array(z.string()).default([]),
    /** 欄位需求矩陣：固定欄位與自訂欄位皆以 fieldKey 控制（visible/required） */
    fieldRequirements: z.array(z.object({ fieldKey: z.string(), visible: z.boolean(), required: z.boolean() })).default([]),
    defaultInstallments: z.number().int().min(1).max(24).default(1),
    termsText: z.string().default(''),
    active: z.boolean().default(true),
});
export type ContractTemplate = z.infer<typeof contractTemplateSchema>;

export const CONTRACT_STATUSES = ['draft', 'active', 'completed', 'terminated', 'expired'] as const;

export const contractSchema = z.object({
    ...baseEntity,
    no: z.string(), // 🔒 C-{yyyy}{seq}
    templateId: z.string().optional(),
    studentId: z.string(), // 🔒
    branchId: z.string(), // 🔒
    courseTypeId: z.string(), // 🔒
    coachId: z.string().optional(),
    totalSessions: z.number().int().positive(), // 🔒
    bonusSessions: z.number().int().min(0).default(0),
    usedSessions: z.number().int().min(0).default(0), // 衍生：completed(+no_show 扣堂) 累計，provider 維護
    price: z.number().int().min(0), // 🔒 TWD
    discount: z.number().int().min(0).default(0),
    signedAt: z.string().optional(),
    startDate: z.string(), // 🔒
    endDate: z.string().optional(),
    status: z.enum(CONTRACT_STATUSES), // 🔒
    statusHistory: z.array(z.object({ from: z.string(), to: z.string(), at: z.string(), by: z.string(), reason: z.string().optional() })).default([]),
    fileAssetIds: z.array(z.string()).default([]),
    note: z.string().default(''),
    custom: z.record(z.unknown()).default({}),
});
export type Contract = z.infer<typeof contractSchema>;

export const installmentSchema = z.object({
    ...baseEntity,
    contractId: z.string(),
    seq: z.number().int().positive(),
    dueDate: z.string(),
    amount: z.number().int().positive(),
    status: z.enum(['pending', 'paid', 'waived']),
    paidAt: z.string().optional(),
    ledgerEntryId: z.string().optional(),
    note: z.string().default(''),
});
export type Installment = z.infer<typeof installmentSchema>;

/** 合約剩餘堂數（顯示層/檢查共用口徑） */
export function remainingSessions(c: Pick<Contract, 'totalSessions' | 'bonusSessions' | 'usedSessions'>): number {
    return c.totalSessions + c.bonusSessions - c.usedSessions;
}

/** 分期試算：total 平均分配、尾差進最後一期（docs/07-crm/05 Wizard 步驟 3） */
export function splitInstallments(total: number, count: number): number[] {
    if (count <= 0) return [];
    const base = Math.floor(total / count);
    const amounts = Array.from({ length: count }, () => base);
    amounts[count - 1] = base + (total - base * count);
    return amounts;
}
