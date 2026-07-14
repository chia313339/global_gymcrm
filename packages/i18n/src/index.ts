/**
 * 語系資源（8 語系 locale JSON 於 T-1.1 建立於 ./locales/{locale}/{namespace}.json）。
 * 術語表：docs/05-i18n.md §4（翻譯強制基準）。
 */
export { SUPPORTED_LOCALES, localeCodeSchema } from '@gymcrm/schemas';
export type { LocaleCode } from '@gymcrm/schemas';

export const DEFAULT_LOCALE = 'zh-TW' as const;
export const FALLBACK_LOCALE = 'zh-TW' as const;

/** 語言切換器顯示名（各語言以自己的文字呈現） */
export const LOCALE_LABELS: Record<string, string> = {
    'zh-TW': '繁體中文',
    'zh-CN': '简体中文',
    en: 'English',
    vi: 'Tiếng Việt',
    th: 'ไทย',
    id: 'Bahasa Indonesia',
    ja: '日本語',
    ko: '한국어',
};
