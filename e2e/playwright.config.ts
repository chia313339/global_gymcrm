import { defineConfig, devices } from '@playwright/test';

/**
 * G8 E2E + RWD 門檻（docs/09-quality-ci.md）
 * 4 projects：crm/hub × desktop(1280) / mobile(375)
 * 對象：兩 app 的靜態產出（nuxt generate）—— 與部署形態一致
 */
const CRM_URL = 'http://localhost:4173';
const HUB_URL = 'http://localhost:4174';

const mobile = {
    ...devices['iPhone 13'],
    viewport: { width: 375, height: 812 },
    defaultBrowserType: 'chromium' as const,
};
const desktop = { viewport: { width: 1280, height: 800 } };

export default defineConfig({
    testDir: './specs',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: '../playwright-report' }]] : 'list',
    use: {
        trace: 'retain-on-failure',
    },
    projects: [
        { name: 'crm-desktop', testMatch: 'crm/**', use: { baseURL: CRM_URL, ...desktop } },
        { name: 'crm-mobile', testMatch: 'crm/**', use: { baseURL: CRM_URL, ...mobile } },
        { name: 'hub-mobile', testMatch: 'hub/**', use: { baseURL: HUB_URL, ...mobile } },
        { name: 'hub-desktop', testMatch: 'hub/**', use: { baseURL: HUB_URL, ...desktop } },
    ],
    webServer: [
        {
            // 直接使用 bin 路徑（pnpm exec 會改變 cwd 導致相對路徑失效）
            command: '../node_modules/.bin/serve -s ../apps/crm/.output/public -l 4173',
            url: CRM_URL,
            reuseExistingServer: !process.env.CI,
            timeout: 60_000,
        },
        {
            command: '../node_modules/.bin/serve -s ../apps/hub/.output/public -l 4174',
            url: HUB_URL,
            reuseExistingServer: !process.env.CI,
            timeout: 60_000,
        },
    ],
});
