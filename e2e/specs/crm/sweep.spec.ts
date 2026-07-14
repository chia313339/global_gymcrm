import { expect, expectNoHorizontalScroll, test } from '../../fixtures';

/**
 * CRM 全路由巡檢（T-6.3/T-6.7）：owner 登入後走訪每個模組頁面，
 * 每頁斷言無 console error（fixture）＋無水平捲動。跨 desktop/mobile viewport。
 */
const ROUTES = [
    '/',
    '/booking',
    '/booking/list',
    '/students',
    '/students/stu-mia',
    '/contracts',
    '/contracts/new',
    '/contracts/con-mia',
    '/training',
    '/branches',
    '/staff',
    '/finance',
    '/finance/receivables',
    '/finance/reports',
    '/performance',
    '/performance/branches',
    '/performance/coaches',
    '/me',
    '/admin',
    '/admin/roles',
    '/admin/fields',
    '/admin/options',
    '/admin/course-types',
    '/admin/import',
    '/admin/subscription',
    '/admin/settings',
];

test('CRM 全路由巡檢（owner）', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByRole('button', { name: /負責人|Owner/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });

    for (const route of ROUTES) {
        await page.goto(route);
        // 每頁至少有主要內容容器渲染（非空白/非 500）
        await expect(page.locator('main, .main-content, #__nuxt')).toBeVisible();
        await page.waitForTimeout(250); // 讓 mock 延遲的資料載入
        await expectNoHorizontalScroll(page);
    }
});
