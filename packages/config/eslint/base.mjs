import js from '@eslint/js';
import tseslint from 'typescript-eslint';

/**
 * 共用 ESLint 基底（G1 門檻的一部分，docs/09-quality-ci.md）。
 * 原則：擋正確性問題，風格從寬（模板衍生程式碼不強改）。
 */
export default tseslint.config(
    {
        ignores: ['node_modules/**', '.nuxt/**', '.output/**', 'dist/**', 'coverage/**', '.turbo/**'],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        rules: {
            '@typescript-eslint/no-explicit-any': 'off',
            '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
            'no-empty': ['error', { allowEmptyCatch: true }],
        },
    },
    {
        // CommonJS 設定檔（tailwind.config.cjs 等）合法使用 require
        files: ['**/*.cjs'],
        languageOptions: {
            sourceType: 'commonjs',
        },
        rules: {
            '@typescript-eslint/no-require-imports': 'off',
        },
    },
);
