import { z } from 'zod';

/** schema 版本 */
export const SCHEMA_VERSION = '1.0.0';

/** 支援語系（docs/05-i18n.md §1；zh-TW 為預設與撰寫基準） */
export const SUPPORTED_LOCALES = ['zh-TW', 'zh-CN', 'en', 'vi', 'th', 'id', 'ja', 'ko'] as const;
export type LocaleCode = (typeof SUPPORTED_LOCALES)[number];
export const localeCodeSchema = z.enum(SUPPORTED_LOCALES);

/** 共通欄位（所有實體皆有；docs/02 慣例） */
export const baseEntity = {
    id: z.string(),
    orgId: z.string(),
    createdAt: z.string(), // ISO UTC
    updatedAt: z.string(),
    createdBy: z.string().optional(),
};

/** 列表查詢（docs/03 §2） */
export const listQuerySchema = z.object({
    page: z.number().int().min(1).optional(),
    pageSize: z.number().int().min(1).max(100).optional(),
    sort: z.string().optional(), // 'createdAt:desc'
    search: z.string().optional(),
    filters: z.record(z.union([z.string(), z.array(z.string())])).optional(),
    branchId: z.string().optional(),
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
});
export type ListQuery = z.infer<typeof listQuerySchema>;

export interface Paged<T> {
    data: T[];
    meta: { page: number; pageSize: number; total: number };
}

/** 錯誤碼目錄（docs/03 §2；i18n key = errors.{code}） */
export const ERROR_CODES = [
    'UNAUTHORIZED',
    'FORBIDDEN',
    'NOT_FOUND',
    'VALIDATION_FAILED',
    'EMAIL_TAKEN',
    'CONTRACT_NO_SESSIONS_LEFT',
    'BOOKING_CONFLICT',
    'BOOKING_CANCEL_WINDOW_PASSED',
    'BOOKING_LOCKED',
    'FILE_TOO_LARGE',
    'FILE_TYPE_INVALID',
    'CSV_INVALID',
    'ALREADY_SIGNED',
    'NOT_SIGNABLE',
    'SUBSCRIPTION_LIMIT_REACHED',
    'LAST_BRANCH_MANAGER',
    'LAST_OWNER',
    'HAS_ACTIVE_CONTRACTS',
    'SYSTEM_PROTECTED',
    'NOT_IMPLEMENTED',
    'INTERNAL_ERROR',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const apiErrorSchema = z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    details: z.record(z.array(z.string())).optional(),
});
export type ApiErrorShape = z.infer<typeof apiErrorSchema>;

/** 統一的 API 錯誤（mock 與未來 http provider 都丟這個） */
export class ApiError extends Error {
    code: ErrorCode;
    details?: Record<string, string[]>;
    constructor(code: ErrorCode, message?: string, details?: Record<string, string[]>) {
        super(message ?? code);
        this.name = 'ApiError';
        this.code = code;
        this.details = details;
    }
}
