export default defineNuxtConfig({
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

    // M0：沿用模板語系檔；T-1.1 換成 packages/i18n 的 8 語系
    i18n: {
        locales: [
            { code: 'da', file: 'da.json' },
            { code: 'de', file: 'de.json' },
            { code: 'el', file: 'fr.json' },
            { code: 'en', file: 'en.json' },
            { code: 'es', file: 'es.json' },
            { code: 'fr', file: 'fr.json' },
            { code: 'hu', file: 'hu.json' },
            { code: 'it', file: 'it.json' },
            { code: 'ja', file: 'ja.json' },
            { code: 'pl', file: 'pl.json' },
            { code: 'pt', file: 'pt.json' },
            { code: 'ru', file: 'ru.json' },
            { code: 'sv', file: 'sv.json' },
            { code: 'tr', file: 'tr.json' },
            { code: 'zh', file: 'zh.json' },
            { code: 'ae', file: 'ae.json' },
        ],
        defaultLocale: 'en',
        strategy: 'no_prefix',
    },
    router: {
        options: { linkExactActiveClass: 'active' },
    },
    compatibilityDate: '2024-09-21',
});
