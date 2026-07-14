import { z } from 'zod';
import { baseEntity } from './common';

export const ledgerCategorySchema = z.object({
    ...baseEntity,
    name: z.string().min(1),
    kind: z.enum(['income', 'expense']),
    system: z.boolean().default(false),
    active: z.boolean().default(true),
});
export type LedgerCategory = z.infer<typeof ledgerCategorySchema>;

export const PAYMENT_METHODS = ['cash', 'transfer', 'card', 'ecpay', 'other'] as const;

/** 流水帳：只沖銷不刪除（會計原則，docs/02 §7） */
export const ledgerEntrySchema = z.object({
    ...baseEntity,
    no: z.string(), // 🔒 L-{yyyyMM}{seq}
    branchId: z.string(), // 🔒
    date: z.string(), // 🔒 交易日 YYYY-MM-DD
    kind: z.enum(['income', 'expense']), // 🔒
    categoryId: z.string(), // 🔒
    amount: z.number().int().positive(), // 🔒 一律正數，方向由 kind 決定
    paymentMethod: z.string().default('cash'),
    studentId: z.string().optional(),
    contractId: z.string().optional(),
    installmentId: z.string().optional(),
    note: z.string().default(''),
    refNo: z.string().default(''),
    status: z.enum(['normal', 'voided']), // 🔒
    voidedAt: z.string().optional(),
    voidedBy: z.string().optional(),
    voidReason: z.string().optional(),
});
export type LedgerEntry = z.infer<typeof ledgerEntrySchema>;

/** 應收帳款 aging 分桶（docs/07-crm/08；邊界：逾期天數 1–30 / 31–60 / 61–90 / 90+） */
export type AgingBucket = 'not_due' | 'd1_30' | 'd31_60' | 'd61_90' | 'd90_plus';
export function agingBucketOf(dueDate: string, today: string): AgingBucket {
    const due = new Date(dueDate + 'T00:00:00');
    const now = new Date(today + 'T00:00:00');
    const days = Math.floor((now.getTime() - due.getTime()) / 86400000);
    if (days <= 0) return 'not_due';
    if (days <= 30) return 'd1_30';
    if (days <= 60) return 'd31_60';
    if (days <= 90) return 'd61_90';
    return 'd90_plus';
}
