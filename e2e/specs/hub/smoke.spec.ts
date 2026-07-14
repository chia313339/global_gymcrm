import { expect, expectNoHorizontalScroll, test } from '../../fixtures';

// T-0.7 smoke：HUB mobile shell 可載入、底部 Tab 存在、無水平捲動
test('HUB 首頁載入（mobile shell）', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'GymCRM Hub' })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('nav')).toBeVisible();
    await expect(page.locator('nav >> text=Home')).toBeVisible();
    await expectNoHorizontalScroll(page);
});
