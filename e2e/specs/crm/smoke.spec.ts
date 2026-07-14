import { expect, expectNoHorizontalScroll, test } from '../../fixtures';

// CRM 冒煙：登入頁載入、一鍵登入進儀表板、無水平捲動、無 console error
test('CRM 登入頁載入', async ({ page }) => {
    await page.goto('/auth/login');
    await expect(page.getByRole('heading', { name: /GymCRM/ })).toBeVisible({ timeout: 15_000 });
    await expectNoHorizontalScroll(page);
});

test('一鍵登入負責人進入儀表板', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByRole('button', { name: /負責人|Owner/ }).click();
    // 儀表板問候語出現
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });
    await expectNoHorizontalScroll(page);
});
