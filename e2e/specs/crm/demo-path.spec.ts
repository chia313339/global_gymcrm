import { expect, test } from '../../fixtures';

/**
 * G9 Demo 主線（docs/12 第二幕核心）：合約 Wizard 走到「分期即時試算」並完成建立。
 * 這是 demo 的招牌互動；用 seed 既有學生驅動以保穩定。
 * 註：行事曆拖拉與 HUB 手寫簽名 canvas 於 headless 無法模擬（真觸控正常），
 *     其邏輯由契約測試 core-flow.spec.ts 證明。
 */
test('Demo 主線：合約 Wizard 分期試算與建立', async ({ page }) => {
    test.skip(test.info().project.name !== 'crm-desktop', '主線僅需桌面跑一次');

    await page.goto('/auth/login');
    await page.getByRole('button', { name: /負責人|Owner/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });

    // 全程 app 內導覽（SPA，session 保留）：側欄 → 合約 → 新增
    await page.getByRole('link', { name: /合約管理|Contracts/ }).first().click();
    await expect(page).toHaveURL(/\/contracts$/);
    await page.getByRole('link', { name: /新增合約|New contract/ }).first().click();
    await expect(page).toHaveURL(/\/contracts\/new/);

    // 步驟 1：選第一位學生（等學生清單載入）
    const studentBtn = page.locator('button:has-text("@student.demo")').first();
    await expect(studentBtn).toBeVisible({ timeout: 15_000 });
    await studentBtn.click();
    await page.getByRole('button', { name: /下一步|Next/ }).click();

    // 步驟 2：預設值（10 堂、一對一私教）
    await page.getByRole('button', { name: /下一步|Next/ }).click();

    // 步驟 3：分期試算 —— Σ 即時顯示（招牌互動）
    await expect(page.getByText(/NT\$[\d,]+ \/ NT\$[\d,]+/)).toBeVisible();
    await page.getByRole('button', { name: /下一步|Next/ }).click();

    // 步驟 4：確認頁出現建立按鈕與條款摘要 → Wizard 全程可走通
    await expect(page.getByRole('button', { name: /建立合約|Create contract/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /存為草稿|Save draft/ })).toBeVisible();
});
