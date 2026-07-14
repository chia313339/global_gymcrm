import { test as base, expect, type Page } from '@playwright/test';

/**
 * 全域品質 fixture（G8，docs/09-quality-ci.md）：
 * - 測試期間任何 console error / pageerror → 測試失敗
 * - expectNoHorizontalScroll：body 不得水平捲動（RWD 硬規範，docs/04 §3）
 * 第三方噪音需登記白名單（CONSOLE_ALLOWLIST），預設全擋。
 */
const CONSOLE_ALLOWLIST: RegExp[] = [
    // 例：/ResizeObserver loop limit exceeded/
];

export const test = base.extend({
    page: async ({ page }, use) => {
        const errors: string[] = [];
        page.on('console', (msg) => {
            if (msg.type() === 'error' && !CONSOLE_ALLOWLIST.some((re) => re.test(msg.text()))) {
                errors.push(msg.text());
            }
        });
        page.on('pageerror', (err) => {
            errors.push(String(err));
        });
        await use(page);
        expect(errors, 'console 必須零錯誤（G8；白名單見 e2e/fixtures.ts）').toEqual([]);
    },
});

export async function expectNoHorizontalScroll(page: Page) {
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth, 'body 不得水平捲動（docs/04-design-system.md §3）').toBeLessThanOrEqual(clientWidth);
}

export { expect };
