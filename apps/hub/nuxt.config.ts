export default defineNuxtConfig({
    // 與 packages/config tsconfig 對齊（不啟用 noUncheckedIndexedAccess）
    typescript: { tsConfig: { compilerOptions: { noUncheckedIndexedAccess: false } } },
    // 純靜態 SPA（Firebase Hosting / 離線 demo）— docs/adr/ADR-002-mock-first.md
    ssr: false,

    devServer: {
        port: 3001,
    },

    app: {
        head: {
            title: 'GymCRM Hub',
            titleTemplate: '%s | GymCRM Hub',
            htmlAttrs: {
                lang: 'zh-TW',
            },
            meta: [
                { charset: 'utf-8' },
                {
                    name: 'viewport',
                    content: 'width=device-width, initial-scale=1, maximum-scale=1, shrink-to-fit=no, viewport-fit=cover',
                },
                { name: 'description', content: 'GymCRM Hub - your training companion' },
                { name: 'format-detection', content: 'telephone=no' },
                { name: 'theme-color', content: '#4361ee' },
            ],
            link: [
                { rel: 'icon', type: 'image/x-icon', href: '/favicon.png' },
                {
                    rel: 'stylesheet',
                    href: 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800&display=swap',
                },
            ],
        },
    },

    runtimeConfig: {
        public: {
            apiMode: 'mock', // NUXT_PUBLIC_API_MODE: mock | http
            apiBaseUrl: '', // NUXT_PUBLIC_API_BASE_URL
            app: 'hub', // NUXT_PUBLIC_APP
            demoMode: '1', // NUXT_PUBLIC_DEMO_MODE
        },
    },

    css: ['~/assets/css/app.css'],
    postcss: {
        plugins: {
            tailwindcss: {},
            autoprefixer: {},
        },
    },
    modules: ['@pinia/nuxt', '@nuxtjs/i18n'],

    // 8 語系 messages 由 i18n/i18n.config.ts 從 @gymcrm/i18n 提供（docs/05-i18n.md）
    i18n: {
        locales: [
            { code: 'zh-TW', name: '繁體中文' },
            { code: 'zh-CN', name: '简体中文' },
            { code: 'en', name: 'English' },
            { code: 'vi', name: 'Tiếng Việt' },
            { code: 'th', name: 'ไทย' },
            { code: 'id', name: 'Bahasa Indonesia' },
            { code: 'ja', name: '日本語' },
            { code: 'ko', name: '한국어' },
        ],
        defaultLocale: 'zh-TW',
        strategy: 'no_prefix',
        vueI18n: 'i18n.config.ts',
    },
    router: {
        options: { linkExactActiveClass: 'active' },
    },
    compatibilityDate: '2024-09-21',
});
