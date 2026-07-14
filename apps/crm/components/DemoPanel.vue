<template>
    <div v-if="demoMode" class="fixed bottom-4 z-[80] ltr:left-4 rtl:right-4">
        <!-- 浮動按鈕 -->
        <button
            v-if="!open"
            type="button"
            class="grid h-11 w-11 place-content-center rounded-full bg-black/80 text-lg text-white shadow-lg hover:bg-black"
            :title="$t('demo.panel')" :aria-label="$t('a11y.demoPanel')"
            @click="open = true"
        >
            🎬
        </button>

        <!-- 面板 -->
        <div v-else class="w-64 rounded-2xl border border-[#e0e6ed] bg-white p-4 shadow-2xl dark:border-[#191e3a] dark:bg-[#0e1726]">
            <div class="mb-3 flex items-center justify-between">
                <span class="text-sm font-bold">🎬 {{ $t('demo.panel') }}</span>
                <button type="button" class="text-white-dark hover:text-danger" @click="open = false"><icon-x /></button>
            </div>

            <!-- 快速切換帳號 -->
            <div class="mb-3">
                <div class="mb-1 text-xs font-semibold text-white-dark">{{ $t('demo.quickSwitch') }}</div>
                <div class="grid grid-cols-2 gap-1">
                    <button v-for="acc in accounts" :key="acc.email" type="button" class="rounded-lg bg-primary/10 px-2 py-1.5 text-xs text-primary hover:bg-primary/20" @click="switchTo(acc.email)">{{ acc.label }}</button>
                </div>
            </div>

            <!-- 延遲/錯誤 -->
            <div class="mb-3 space-y-2">
                <label class="flex items-center justify-between text-xs">
                    <span>{{ $t('demo.latency') }}</span>
                    <input type="checkbox" class="form-checkbox" :checked="latencyOn" @change="toggleLatency" />
                </label>
                <label class="flex items-center justify-between text-xs">
                    <span>{{ $t('demo.failInjection') }}</span>
                    <input type="checkbox" class="form-checkbox" :checked="failOn" @change="toggleFail" />
                </label>
            </div>

            <button type="button" class="btn btn-outline-danger btn-sm w-full" @click="reset">{{ $t('demo.resetData') }}</button>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { DEMO_ACCOUNTS } from '@gymcrm/mock-data';
    import { useSessionStore } from '~/stores/session';

    const api = useApi();
    const session = useSessionStore();
    const { t } = useI18n();
    const demoMode = useRuntimeConfig().public.demoMode === '1';

    const open = ref(false);
    const latencyOn = ref(true);
    const failOn = ref(false);

    const roleLabels: Record<string, string> = { owner: t('auth.roleOwner'), branch_manager: t('auth.roleManager'), coach: t('auth.roleCoach'), front_desk: t('auth.roleDesk') };
    const accounts = DEMO_ACCOUNTS.map((a) => ({ email: a.email, label: roleLabels[a.role] ?? a.role }));

    onMounted(() => {
        const c = api.demo.controls();
        latencyOn.value = c.latencyMs !== 0;
        failOn.value = c.failRate > 0;
    });

    function setControls() {
        api.demo.setControls({ latencyMs: latencyOn.value ? [150, 400] : 0, failRate: failOn.value ? 0.5 : 0 });
    }
    const toggleLatency = () => {
        latencyOn.value = !latencyOn.value;
        setControls();
    };
    const toggleFail = () => {
        failOn.value = !failOn.value;
        setControls();
    };
    async function switchTo(email: string) {
        const s = await api.auth.login(email, 'demo1234');
        session.set(s);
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
