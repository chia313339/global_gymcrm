<template>
    <div class="min-h-screen bg-[#fafafa] font-nunito text-sm font-normal antialiased dark:bg-[#060818]">
        <div class="relative mx-auto flex min-h-screen w-full max-w-md flex-col bg-white shadow-lg dark:bg-[#0e1726]">
            <!-- Header -->
            <header class="sticky top-0 z-20 flex items-center justify-between border-b border-[#e0e6ed] bg-white px-4 py-3 dark:border-[#191e3a] dark:bg-[#0e1726]">
                <div class="flex items-center gap-2">
                    <span class="grid h-8 w-8 place-content-center rounded-lg bg-primary text-base font-extrabold text-white">G</span>
                    <span class="text-base font-bold text-black dark:text-white">GymCRM Hub</span>
                </div>
                <div class="relative">
                    <button type="button" class="grid h-9 w-9 place-content-center rounded-full bg-[#f1f2f3] text-[#506690] dark:bg-[#191e3a]" @click="menuOpen = !menuOpen">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-3.3 3.6-5 8-5s8 1.7 8 5" stroke-linecap="round" /></svg>
                    </button>
                    <div v-if="menuOpen" class="absolute right-0 top-11 z-30 w-56 rounded-xl border border-[#e0e6ed] bg-white p-2 shadow-xl dark:border-[#191e3a] dark:bg-[#0e1726]">
                        <!-- 切換檢視 -->
                        <template v-if="views.length">
                            <div class="px-2 py-1 text-xs font-semibold text-white-dark">{{ $t('hub.switchView') }}</div>
                            <button type="button" class="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-[#1a2941]" :class="!isViewingOther ? 'text-primary' : ''" @click="switchTo(null)">
                                <span class="grid h-6 w-6 place-content-center rounded-full bg-primary/10 text-xs">👤</span>{{ $t('hub.myself') }}
                            </button>
                            <button v-for="v in views" :key="v.studentId" type="button" class="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-[#1a2941]" :class="viewAs === v.studentId ? 'text-primary' : ''" @click="switchTo(v.studentId)">
                                <span class="grid h-6 w-6 place-content-center rounded-full bg-primary/10 text-xs">{{ v.name.slice(0, 1) }}</span>{{ v.name }}
                            </button>
                            <div class="my-1 border-t border-[#e0e6ed] dark:border-[#191e3a]" />
                        </template>
                        <!-- 語言 -->
                        <select :value="locale" class="mb-1 w-full rounded-lg border border-[#e0e6ed] px-2 py-1.5 text-sm dark:border-[#191e3a] dark:bg-[#1a2941]" @change="changeLang(($event.target as HTMLSelectElement).value)">
                            <option v-for="l in locales" :key="l.code" :value="l.code">{{ l.label }}</option>
                        </select>
                        <button type="button" class="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-danger hover:bg-gray-100 dark:hover:bg-[#1a2941]" @click="logout">{{ $t('nav.logout') }}</button>
                    </div>
                </div>
            </header>

            <!-- view-as banner -->
            <div v-if="isViewingOther" class="bg-warning/15 px-4 py-2 text-center text-xs font-semibold text-warning">
                👁 {{ $t('hub.viewingReadonly', { name: viewingName }) }}
            </div>

            <main class="flex-1 overflow-y-auto px-4 pb-24 pt-4">
                <NuxtPage />
            </main>

            <!-- Bottom tab -->
            <nav class="fixed bottom-0 left-1/2 z-20 w-full max-w-md -translate-x-1/2 border-t border-[#e0e6ed] bg-white pb-[env(safe-area-inset-bottom)] dark:border-[#191e3a] dark:bg-[#0e1726]">
                <div class="grid grid-cols-4">
                    <NuxtLink v-for="t in tabs" :key="t.to" :to="t.to" class="flex min-h-[52px] flex-col items-center justify-center gap-0.5" :class="isActive(t.to) ? 'text-primary' : 'text-[#888ea8]'">
                        <span class="text-lg">{{ t.emoji }}</span>
                        <span class="text-[11px] font-semibold">{{ t.label }}</span>
                    </NuxtLink>
                </div>
            </nav>
            <demo-panel />
        </div>
    </div>
</template>

<script setup lang="ts">
    import { LOCALE_LABELS } from '@gymcrm/i18n';
    import appSetting from '@/app-setting';
    import { useSessionStore } from '~/stores/session';

    const api = useApi();
    const session = useSessionStore();
    const route = useRoute();
    const { t, locale, setLocale } = useI18n();

    const menuOpen = ref(false);
    const views = ref<{ studentId: string; name: string }[]>([]);
    const viewingName = ref('');

    const viewAs = computed(() => session.viewAsStudentId);
    const isViewingOther = computed(() => session.isViewingOther);
    const locales = Object.entries(LOCALE_LABELS).map(([code, label]) => ({ code, label }));

    const tabs = computed(() => [
        { to: '/', emoji: '🏠', label: t('nav.home') },
        { to: '/training', emoji: '💪', label: t('nav.training') },
        { to: '/coaches', emoji: '🧑‍🏫', label: t('nav.coaches') },
        { to: '/me', emoji: '👤', label: t('nav.me') },
    ]);
    const isActive = (to: string) => (to === '/' ? route.path === '/' : route.path.startsWith(to));

    function changeLang(code: string) {
        setLocale(code as 'zh-TW');
        if (import.meta.client) localStorage.setItem('i18n_locale', code);
    }
    async function switchTo(id: string | null) {
        session.setViewAs(id);
        menuOpen.value = false;
        await refreshContext();
        await navigateTo('/');
        if (import.meta.client) window.location.reload();
    }
    function logout() {
        session.clear();
        navigateTo('/auth/signin');
    }
    async function refreshContext() {
        try {
            const ctx = await api.hub.context();
            views.value = ctx.availableViews.map((v) => ({ studentId: v.studentId, name: v.name }));
            viewingName.value = ctx.viewing.name;
        } catch {
            /* ignore */
        }
    }

    onMounted(async () => {
        appSetting.init(setLocale);
        await refreshContext();
    });
</script>
