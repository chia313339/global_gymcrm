<template>
    <header class="z-40" :class="{ dark: store.semidark && store.menu === 'horizontal' }">
        <div class="shadow-sm">
            <div class="relative flex w-full items-center bg-white px-5 py-2.5 dark:bg-[#0e1726]">
                <!-- sidebar toggle + logo（手機） -->
                <div class="horizontal-logo flex items-center justify-between ltr:mr-2 rtl:ml-2 lg:hidden">
                    <NuxtLink to="/" class="main-logo flex shrink-0 items-center gap-2">
                        <span class="grid h-8 w-8 place-content-center rounded-lg bg-primary text-base font-extrabold text-white">G</span>
                        <span class="hidden align-middle text-lg font-semibold dark:text-white-light md:inline">GymCRM</span>
                    </NuxtLink>
                    <button
                        type="button"
                        class="collapse-icon flex flex-none rounded-full bg-white-light/40 p-2 hover:bg-white-light/90 hover:text-primary ltr:ml-2 rtl:mr-2 dark:bg-dark/40 dark:text-[#d0d2d6] dark:hover:bg-dark/60 lg:hidden"
                        @click="store.toggleSidebar()"
                        :aria-label="$t('a11y.toggleSidebar')"
                    >
                        <icon-menu class="h-5 w-5" />
                    </button>
                </div>

                <div class="hidden sm:block">
                    <button type="button" class="collapse-icon flex flex-none rounded-full bg-white-light/40 p-2 hover:bg-white-light/90 hover:text-primary dark:bg-dark/40 dark:text-[#d0d2d6] dark:hover:bg-dark/60" :aria-label="$t('a11y.toggleSidebar')" @click="store.toggleSidebar()">
                        <icon-menu class="h-5 w-5" />
                    </button>
                </div>

                <div class="flex items-center space-x-1.5 ltr:ml-auto rtl:mr-auto rtl:space-x-reverse dark:text-[#d0d2d6] sm:flex-1 sm:justify-end">
                    <!-- 主題切換 -->
                    <div>
                        <button v-if="store.theme === 'light'" type="button" class="flex items-center rounded-full bg-white-light/40 p-2 hover:bg-white-light/90 hover:text-primary dark:bg-dark/40 dark:hover:bg-dark/60" @click="store.toggleTheme('dark')" :aria-label="$t('a11y.toggleTheme')">
                            <icon-sun />
                        </button>
                        <button v-if="store.theme === 'dark'" type="button" class="flex items-center rounded-full bg-white-light/40 p-2 hover:bg-white-light/90 hover:text-primary dark:bg-dark/40 dark:hover:bg-dark/60" @click="store.toggleTheme('system')" :aria-label="$t('a11y.toggleTheme')">
                            <icon-moon />
                        </button>
                        <button v-if="store.theme === 'system'" type="button" class="flex items-center rounded-full bg-white-light/40 p-2 hover:bg-white-light/90 hover:text-primary dark:bg-dark/40 dark:hover:bg-dark/60" @click="store.toggleTheme('light')" :aria-label="$t('a11y.toggleTheme')">
                            <icon-laptop />
                        </button>
                    </div>

                    <!-- 語言切換 -->
                    <div class="dropdown shrink-0">
                        <client-only>
                            <Popper :placement="store.rtlClass === 'rtl' ? 'bottom-start' : 'bottom-end'" offsetDistance="8">
                                <button type="button" class="flex items-center gap-1 rounded-full bg-white-light/40 px-3 py-2 text-xs font-semibold hover:bg-white-light/90 hover:text-primary dark:bg-dark/40 dark:hover:bg-dark/60" :aria-label="$t('a11y.selectLanguage')">
                                    🌐 <span class="uppercase">{{ store.locale }}</span>
                                </button>
                                <template #content="{ close }">
                                    <ul class="grid w-40 gap-0.5 rounded bg-white p-2 font-semibold text-dark shadow dark:bg-[#0e1726] dark:text-white-dark">
                                        <li v-for="item in store.languageList" :key="item.code">
                                            <button type="button" class="flex w-full items-center rounded px-2 py-1.5 text-sm hover:bg-primary/10 hover:text-primary" :class="{ 'bg-primary/10 text-primary': store.locale === item.code }" @click="changeLanguage(item); close()">
                                                {{ item.name }}
                                            </button>
                                        </li>
                                    </ul>
                                </template>
                            </Popper>
                        </client-only>
                    </div>

                    <!-- 通知 -->
                    <div class="dropdown shrink-0">
                        <client-only>
                            <Popper :placement="store.rtlClass === 'rtl' ? 'bottom-start' : 'bottom-end'" offsetDistance="8">
                                <button type="button" class="relative flex items-center rounded-full bg-white-light/40 p-2 hover:bg-white-light/90 hover:text-primary dark:bg-dark/40 dark:hover:bg-dark/60" :aria-label="$t('a11y.notifications')">
                                    <icon-bell-bing />
                                    <span v-if="unread > 0" class="absolute top-0 flex h-2 w-2 ltr:right-0 rtl:left-0"><span class="absolute h-full w-full animate-ping rounded-full bg-danger/50" /><span class="relative inline-flex h-2 w-2 rounded-full bg-danger" /></span>
                                </button>
                                <template #content="{ close }">
                                    <ul class="w-80 divide-y rounded bg-white !py-0 text-dark shadow dark:divide-white/10 dark:bg-[#0e1726] dark:text-white-dark">
                                        <li class="px-4 py-2 font-semibold">{{ $t('nav.dashboard') }} · {{ unread }}</li>
                                        <template v-if="notifications.length">
                                            <li v-for="n in notifications" :key="n.id">
                                                <NuxtLink :to="n.link || '/'" class="block px-4 py-2 hover:bg-primary/5" @click="markRead(n.id); close()">
                                                    <div class="text-sm font-semibold" :class="n.readAt ? 'text-white-dark' : ''">{{ n.title }}</div>
                                                    <div class="text-xs text-white-dark">{{ n.body }}</div>
                                                </NuxtLink>
                                            </li>
                                        </template>
                                        <li v-else class="px-4 py-6 text-center text-sm text-white-dark">{{ $t('common.noData') }}</li>
                                    </ul>
                                </template>
                            </Popper>
                        </client-only>
                    </div>

                    <!-- 帳號 -->
                    <div class="dropdown flex shrink-0">
                        <client-only>
                            <Popper :placement="store.rtlClass === 'rtl' ? 'bottom-start' : 'bottom-end'" offsetDistance="8">
                                <button type="button" class="group relative" :aria-label="$t('a11y.account')">
                                    <span class="grid h-9 w-9 place-content-center rounded-full bg-primary text-sm font-bold text-white">{{ initials }}</span>
                                </button>
                                <template #content="{ close }">
                                    <ul class="w-56 rounded bg-white !py-0 font-semibold text-dark shadow dark:bg-[#0e1726] dark:text-white-dark">
                                        <li class="border-b border-white-light px-4 py-3 dark:border-white/10">
                                            <div class="truncate text-sm text-black dark:text-white">{{ session.session?.name }}</div>
                                            <div class="truncate text-xs text-white-dark">{{ session.session?.email }}</div>
                                        </li>
                                        <li>
                                            <NuxtLink to="/me" class="flex items-center px-4 py-2 text-sm hover:text-primary" @click="close()">
                                                <icon-user class="h-4 w-4 shrink-0 ltr:mr-2 rtl:ml-2" />{{ $t('nav.profile') }}
                                            </NuxtLink>
                                        </li>
                                        <li class="border-t border-white-light dark:border-white/10">
                                            <button type="button" class="flex w-full items-center px-4 py-2 text-sm text-danger" @click="logout(); close()">
                                                <icon-logout class="h-4 w-4 shrink-0 rotate-90 ltr:mr-2 rtl:ml-2" />{{ $t('nav.logout') }}
                                            </button>
                                        </li>
                                    </ul>
                                </template>
                            </Popper>
                        </client-only>
                    </div>
                </div>
            </div>
        </div>
    </header>
</template>

<script setup lang="ts">
    import appSetting from '@/app-setting';
    import { useAppStore } from '@/stores/index';
    import { useSessionStore } from '~/stores/session';

    const store = useAppStore();
    const session = useSessionStore();
    const api = useApi();
    const { setLocale } = useI18n();

    const changeLanguage = (item: { code: string; name: string }) => {
        appSetting.toggleLanguage(item, setLocale);
    };

    const initials = computed(() => (session.session?.name ?? '?').slice(0, 1));

    interface Notif {
        id: string;
        title: string;
        body: string;
        link: string;
        readAt?: string;
    }
    const notifications = ref<Notif[]>([]);
    const unread = ref(0);

    async function loadNotifications() {
        try {
            const res = await api.notifications.list();
            notifications.value = res.items.map((n) => ({ id: n.id, title: n.title, body: n.body, link: n.link, readAt: n.readAt }));
            unread.value = res.unread;
        } catch {
            notifications.value = [];
            unread.value = 0;
        }
    }
    async function markRead(id: string) {
        await api.notifications.markRead(id);
        await loadNotifications();
    }
    function logout() {
        session.clear();
        navigateTo('/auth/login');
    }

    onMounted(loadNotifications);
</script>
