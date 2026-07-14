import { SUPPORTED_LOCALES } from '@gymcrm/schemas';
import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCALE, LOCALE_LABELS } from '../src/index';

describe('@gymcrm/i18n', () => {
    it('預設語系為 zh-TW 且在支援清單內', () => {
        expect(DEFAULT_LOCALE).toBe('zh-TW');
        expect(SUPPORTED_LOCALES).toContain(DEFAULT_LOCALE);
    });

    it('每個支援語系都有顯示名', () => {
        for (const locale of SUPPORTED_LOCALES) {
            expect(LOCALE_LABELS[locale], `缺 ${locale} 顯示名`).toBeTruthy();
        }
    });
});
