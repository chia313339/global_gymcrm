<template>
    <div v-if="demoMode" class="fixed bottom-24 left-1/2 z-[80] w-full max-w-md -translate-x-1/2 px-4">
        <div class="ltr:text-left rtl:text-right">
            <button
                v-if="!open"
                type="button"
                class="grid h-10 w-10 place-content-center rounded-full bg-black/80 text-white shadow-lg"
                :title="$t('demo.panel')" :aria-label="$t('a11y.demoPanel')"
                @click="open = true"
            >
                🎬
            </button>
            <div v-else class="rounded-2xl border border-[#e0e6ed] bg-white p-4 shadow-2xl dark:border-[#191e3a] dark:bg-[#0e1726]">
                <div class="mb-3 flex items-center justify-between">
                    <span class="text-sm font-bold">🎬 {{ $t('demo.panel') }}</span>
                    <button type="button" class="text-white-dark" @click="open = false">✕</button>
                </div>
                <div class="mb-3">
                    <div class="mb-1 text-xs font-semibold text-white-dark">{{ $t('demo.quickSwitch') }}</div>
                    <div class="grid grid-cols-2 gap-1">
                        <button v-for="acc in accounts" :key="acc.email" type="button" class="rounded-lg bg-primary/10 px-2 py-1.5 text-xs text-primary" @click="switchTo(acc.email)">{{ acc.name }}</button>
                    </div>
                </div>
                <button type="button" class="btn btn-outline-danger btn-sm w-full" @click="reset">{{ $t('demo.resetData') }}</button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { HUB_DEMO_ACCOUNTS } from '@gymcrm/mock-data';
    import { useSessionStore } from '~/stores/session';

    const api = useApi();
    const session = useSessionStore();
    const { t } = useI18n();
    const demoMode = useRuntimeConfig().public.demoMode === '1';

    const open = ref(false);
    const accounts = HUB_DEMO_ACCOUNTS;

    async function switchTo(email: string) {
        const s = await api.auth.otpVerify(email, '123456');
        session.set(s);
        session.setViewAs(null);
        session.ready = true;
        open.value = false;
        await navigateTo('/');
        if (import.meta.client) window.location.reload();
    }
    async function reset() {
        if (!window.confirm(t('demo.resetConfirm'))) return;
        await api.demo.reset();
        window.location.href = '/';
    }
</script>
