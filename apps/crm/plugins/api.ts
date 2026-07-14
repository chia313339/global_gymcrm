import { createApiClient, type ApiProvider } from '@gymcrm/api-client';
import { buildSeed, SEED_VERSION } from '@gymcrm/mock-data';
import { useSessionStore } from '~/stores/session';

/** 建立 api client（mock provider），actor 取自 session store（ADR-002） */
export default defineNuxtPlugin((nuxtApp) => {
    const config = useRuntimeConfig();
    const session = useSessionStore(nuxtApp.$pinia as never);

    const api: ApiProvider = createApiClient({
        mode: (config.public.apiMode as 'mock' | 'http') ?? 'mock',
        baseUrl: config.public.apiBaseUrl as string,
        seedVersion: SEED_VERSION,
        buildSeed: () => buildSeed(new Date()),
        getActor: () => session.actor,
    });

    return { provide: { api } };
});
