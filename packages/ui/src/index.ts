/**
 * 共用 UI 元件庫（GDataTable、GFormBuilder…規劃見 docs/04-design-system.md §4）。
 * M0 骨架：常數與 util 起點；元件於 T-1.9 起移植自 vristo-nuxt-main。
 */
export const UI_KIT_VERSION = '0.0.1';

/** 金額格式化（docs/04 §5：NT$ 12,000；口徑統一入口，禁止散落 toLocaleString） */
export function formatCurrency(amount: number, locale = 'zh-TW', currency = 'TWD'): string {
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
    }).format(amount);
}
