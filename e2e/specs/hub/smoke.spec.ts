import { expect, expectNoHorizontalScroll, test } from '../../fixtures';

// HUB 冒煙：OTP 登入頁載入、底部 Tab、無水平捲動、無 console error
test('HUB OTP 登入頁載入', async ({ page }) => {
    await page.goto('/auth/signin');
    await expect(page.getByRole('heading', { name: /GymCRM Hub/ })).toBeVisible({ timeout: 15_000 });
    await expectNoHorizontalScroll(page);
});

test('OTP 登入 mia 進入首頁', async ({ page }) => {
    await page.goto('/auth/signin');
    await page.locator('input[type="email"]').fill('mia@student.demo');
    await page.getByRole('button', { name: /取得驗證碼|Get code/ }).click();
    // 逐格填入 OTP
    const boxes = page.locator('input[inputmode="numeric"]');
    await expect(boxes.first()).toBeVisible({ timeout: 10_000 });
    for (let i = 0; i < 6; i++) await boxes.nth(i).fill(String(i + 1));
    await page.getByRole('button', { name: /驗證|Verify/ }).click();
    // 首頁問候
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });
    await expectNoHorizontalScroll(page);
});
