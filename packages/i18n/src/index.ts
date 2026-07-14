/**
 * 語系資源（8 語系；docs/05-i18n.md）。locale JSON 由 gen-i18n.mjs 產生。
 * 術語表：docs/05-i18n.md §4（翻譯強制基準）。
 */
export { SUPPORTED_LOCALES, localeCodeSchema } from '@gymcrm/schemas';
export type { LocaleCode } from '@gymcrm/schemas';
export { messages } from './messages';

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

/** 貨幣格式（NT$ 12,000，無小數；docs/04 §5） */
export function formatCurrency(amount: number, locale = 'zh-TW'): string {
    const sign = amount < 0 ? '-' : '';
    return `${sign}NT$${new Intl.NumberFormat(locale).format(Math.abs(Math.round(amount)))}`;
}

const WEEKDAY_TW = ['日', '一', '二', '三', '四', '五', '六'];

/** 日期格式（2026/07/14）；withWeekday → 2026/07/14 (二) */
export function formatDate(iso: string | Date, opts: { withWeekday?: boolean; withTime?: boolean } = {}): string {
    const d = typeof iso === 'string' ? new Date(iso) : iso;
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    let s = `${y}/${m}/${day}`;
    if (opts.withWeekday) s += ` (${WEEKDAY_TW[d.getDay()]})`;
    if (opts.withTime) s += ` ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    return s;
}

export function formatTime(iso: string | Date): string {
    const d = typeof iso === 'string' ? new Date(iso) : iso;
    if (Number.isNaN(d.getTime())) return '';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
