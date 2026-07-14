import { expect, expectNoHorizontalScroll, test } from '../../fixtures';

// T-0.7 smoke：CRM 首頁可載入、無水平捲動、無 console error
test('CRM 首頁載入', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'GymCRM Console' })).toBeVisible({ timeout: 15_000 });
    await expectNoHorizontalScroll(page);
});
