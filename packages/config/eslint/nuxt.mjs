import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import base from './base.mjs';

const NO_DIRECT_FETCH = '頁面禁止直接抓取資料，一律經 @gymcrm/api-client（docs/09-quality-ci.md G1 / ADR-002）';

/** Nuxt app 用 ESLint 設定：base + vue + Nuxt 自動匯入全域 + no-direct-fetch 邊界規則 */
export default [
    ...base,
    ...pluginVue.configs['flat/essential'],
    {
        files: ['**/*.vue'],
        languageOptions: {
            parserOptions: { parser: tseslint.parser },
        },
        rules: {
            // TS/typecheck 負責未定義檢查；.vue 內大量 Nuxt 自動匯入
            'no-undef': 'off',
        },
    },
    {
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
                // Nuxt 3 自動匯入（常用集；新增需求時擴充此表而非關規則）
                defineNuxtConfig: 'readonly',
                defineNuxtPlugin: 'readonly',
                defineNuxtRouteMiddleware: 'readonly',
                definePageMeta: 'readonly',
                defineI18nConfig: 'readonly',
                useRuntimeConfig: 'readonly',
                useRoute: 'readonly',
                useRouter: 'readonly',
                useHead: 'readonly',
                useNuxtApp: 'readonly',
                useState: 'readonly',
                useCookie: 'readonly',
                useI18n: 'readonly',
                navigateTo: 'readonly',
                abortNavigation: 'readonly',
                ref: 'readonly',
                computed: 'readonly',
                reactive: 'readonly',
                watch: 'readonly',
                watchEffect: 'readonly',
                onMounted: 'readonly',
                onBeforeUnmount: 'readonly',
                nextTick: 'readonly',
            },
        },
        rules: {
            'vue/multi-word-component-names': 'off',
        },
    },
    {
        // 資料層邊界：頁面/元件/版型/composables 不得直接抓資料（ADR-002 的守門員）
        files: ['pages/**/*.vue', 'components/**/*.vue', 'layouts/**/*.vue', 'composables/**/*.{ts,js}'],
        rules: {
            'no-restricted-globals': ['error', { name: 'fetch', message: NO_DIRECT_FETCH }],
            'no-restricted-syntax': [
                'error',
                { selector: "CallExpression[callee.name='$fetch']", message: NO_DIRECT_FETCH },
                { selector: "CallExpression[callee.name='useFetch']", message: NO_DIRECT_FETCH },
                { selector: "CallExpression[callee.name='useLazyFetch']", message: NO_DIRECT_FETCH },
                { selector: "MemberExpression[object.name='window'][property.name='fetch']", message: NO_DIRECT_FETCH },
                { selector: "ImportDeclaration[source.value='axios']", message: NO_DIRECT_FETCH },
            ],
        },
    },
];
