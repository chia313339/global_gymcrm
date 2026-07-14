import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../../fixtures';

/**
 * 無障礙檢查（WCAG 2.1 A/AA）：對關鍵頁面跑 axe-core，以 serious/critical 為門檻。
 *
 * 排除 color-contrast：Vristo 的次要文字色（white-dark #888ea8）在淺色白底與深色底
 * 之間無法用「單一顏色」同時滿足 4.5:1（數學上矛盾），需要 mode-aware 調色盤改造
 * （設計工作，列 backlog）。此門檻先鎖住高價值的結構性問題（標籤/角色/名稱/aria），
 * 這些才是螢幕報讀器使用者真正的阻礙。
 */
async function scan(page: import('@playwright/test').Page) {
    const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .disableRules(['color-contrast'])
        .analyze();
    return results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
}

test('登入頁無 serious/critical 無障礙違規', async ({ page }) => {
    await page.goto('/auth/login');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });
    const violations = await scan(page);
    expect(violations, JSON.stringify(violations.map((v) => ({ id: v.id, nodes: v.nodes.length })), null, 2)).toEqual([]);
});

test('儀表板無 serious/critical 無障礙違規', async ({ page }) => {
    test.skip(test.info().project.name !== 'crm-desktop', '桌面跑一次即可');
    await page.goto('/auth/login');
    await page.getByRole('button', { name: /負責人|Owner/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(500);
    const violations = await scan(page);
    expect(violations, JSON.stringify(violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })), null, 2)).toEqual([]);
});
