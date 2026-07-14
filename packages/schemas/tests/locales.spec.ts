import { describe, expect, it } from 'vitest';
import { SUPPORTED_LOCALES, apiErrorSchema, localeCodeSchema } from '../src/index';

describe('@gymcrm/schemas', () => {
    it('支援 8 個語系且以 zh-TW 為首', () => {
        expect(SUPPORTED_LOCALES).toHaveLength(8);
        expect(SUPPORTED_LOCALES[0]).toBe('zh-TW');
    });

    it('localeCodeSchema 拒絕未支援語系', () => {
        expect(localeCodeSchema.safeParse('ja').success).toBe(true);
        expect(localeCodeSchema.safeParse('fr').success).toBe(false);
    });

    it('apiErrorSchema 驗證錯誤模型', () => {
        expect(apiErrorSchema.safeParse({ code: 'NOT_FOUND', message: 'not found' }).success).toBe(true);
        expect(apiErrorSchema.safeParse({ message: 'no code' }).success).toBe(false);
    });
});
