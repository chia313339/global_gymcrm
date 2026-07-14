import { expect, expectNoHorizontalScroll, test } from '../../fixtures';

/**
 * HUB 全路由巡檢（T-6.3）：mia OTP 登入後走訪每個頁面，
 * 每頁斷言無 console error＋無水平捲動。手機優先。
 */
const ROUTES = ['/', '/training', '/coaches', '/me'];

test('HUB 全路由巡檢（mia）', async ({ page }) => {
    await page.goto('/auth/signin');
    await page.locator('input[type="email"]').fill('mia@student.demo');
    await page.getByRole('button', { name: /取得驗證碼|Get code/ }).click();
    const boxes = page.locator('input[inputmode="numeric"]');
    await expect(boxes.first()).toBeVisible({ timeout: 10_000 });
    for (let i = 0; i < 6; i++) await boxes.nth(i).fill(String(i + 1));
    await page.getByRole('button', { name: /驗證|Verify/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });

    for (const route of ROUTES) {
        await page.goto(route);
        await expect(page.locator('#__nuxt')).toBeVisible();
        await page.waitForTimeout(300);
        await expectNoHorizontalScroll(page);
    }
});
