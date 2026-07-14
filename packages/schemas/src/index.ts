import { z } from 'zod';

/** schema 版本（M0 骨架；實體 schema 於 T-1.2 建立，藍圖見 docs/02-data-model.md） */
export const SCHEMA_VERSION = '0.0.1';

/** 支援語系（docs/05-i18n.md §1；zh-TW 為預設與撰寫基準） */
export const SUPPORTED_LOCALES = ['zh-TW', 'zh-CN', 'en', 'vi', 'th', 'id', 'ja', 'ko'] as const;
export type LocaleCode = (typeof SUPPORTED_LOCALES)[number];
export const localeCodeSchema = z.enum(SUPPORTED_LOCALES);

/** API 錯誤模型（docs/03-api-contract.md §2；錯誤碼目錄於 T-1.2 補齊） */
export const apiErrorSchema = z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.array(z.string())).optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
