import type { ApiProvider } from '@gymcrm/api-client';

/** 頁面/元件唯一資料入口（禁止直接 fetch，ESLint 強制；ADR-002） */
export function useApi(): ApiProvider {
    return useNuxtApp().$api as ApiProvider;
}
