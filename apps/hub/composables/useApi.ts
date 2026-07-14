import type { ApiProvider } from '@gymcrm/api-client';

export function useApi(): ApiProvider {
    return useNuxtApp().$api as ApiProvider;
}
