<template>
    <div :class="{ 'dark text-white-dark': store.semidark }">
        <nav class="sidebar fixed bottom-0 top-0 z-50 h-full min-h-screen w-[260px] shadow-[5px_0_25px_0_rgba(94,92,154,0.1)] transition-all duration-300">
            <div class="h-full bg-white dark:bg-[#0e1726]">
                <div class="flex items-center justify-between px-4 py-3">
                    <NuxtLink to="/" class="main-logo flex shrink-0 items-center gap-2">
                        <span class="grid h-8 w-8 place-content-center rounded-lg bg-primary text-base font-extrabold text-white">G</span>
                        <span class="align-middle text-xl font-semibold dark:text-white-light">GymCRM</span>
                    </NuxtLink>
                    <a
                        href="javascript:;"
                        class="collapse-icon flex h-8 w-8 items-center rounded-full transition duration-300 hover:bg-gray-500/10 hover:text-primary dark:text-white-light dark:hover:bg-dark-light/10"
                        @click="store.toggleSidebar()"
                        :aria-label="$t('a11y.toggleSidebar')"
                    >
                        <icon-carets-down class="m-auto rotate-90" />
                    </a>
                </div>
                <client-only>
                    <perfect-scrollbar :options="{ swipeEasing: true, wheelPropagation: false }" class="relative h-[calc(100vh-80px)]">
                        <ul class="relative space-y-0.5 p-4 py-0 font-semibold">
                            <template v-for="(group, gi) in visibleGroups" :key="gi">
                                <li v-if="group.label" class="menu nav-item mt-3">
                                    <h2
                                        class="-mx-4 mb-1 flex items-center bg-white-light/30 px-7 py-3 font-extrabold uppercase dark:bg-dark dark:bg-opacity-[0.08]"
                                    >
                                        <span>{{ group.label }}</span>
                                    </h2>
                                </li>
                                <li v-for="item in group.items" :key="item.to" class="menu nav-item">
                                    <NuxtLink :to="item.to" class="nav-link group" @click="onNav">
                                        <div class="flex items-center">
                                            <component :is="item.icon" class="shrink-0 group-hover:!text-primary" />
                                            <span class="text-black ltr:pl-3 dark:text-[#506690] dark:group-hover:text-white-dark">{{ item.label }}</span>
                                        </div>
                                    </NuxtLink>
                                </li>
                            </template>
                        </ul>
                    </perfect-scrollbar>
                </client-only>
            </div>
        </nav>
    </div>
</template>

<script setup lang="ts">
    import type { PermissionKey } from '@gymcrm/schemas';
    import { useAppStore } from '@/stores/index';
    import { useCan } from '~/composables/useCan';

    const store = useAppStore();
    const route = useRoute();
    const { t } = useI18n();
    const { can } = useCan();

    interface NavItem {
        to: string;
        label: string;
        icon: string;
        perm?: PermissionKey | PermissionKey[];
    }
    interface NavGroup {
        label?: string;
        items: NavItem[];
    }

    // 圖示沿用 vristo 內建元件（auto-import）
    const groups = computed<NavGroup[]>(() => [
        {
            items: [
                { to: '/', label: t('nav.dashboard'), icon: 'icon-layout-grid' },
                { to: '/booking', label: t('nav.booking'), icon: 'icon-calendar', perm: 'booking.view' },
                { to: '/students', label: t('nav.students'), icon: 'icon-users-group', perm: 'students.view' },
                { to: '/contracts', label: t('nav.contracts'), icon: 'icon-clipboard-text', perm: 'contracts.view' },
                { to: '/training', label: t('nav.training'), icon: 'icon-bolt', perm: 'training.view' },
            ],
        },
        {
            label: t('nav.admin'),
            items: [
                { to: '/branches', label: t('nav.branches'), icon: 'icon-home', perm: 'branches.view' },
                { to: '/staff', label: t('nav.staff'), icon: 'icon-user-plus', perm: 'staff.view' },
                { to: '/finance', label: t('nav.finance'), icon: 'icon-cash-banknotes', perm: 'finance.view' },
                {
                    to: '/performance',
                    label: t('nav.performance'),
                    icon: 'icon-chart-square',
                    perm: ['performance.view_own', 'performance.view_branch', 'performance.view_org'],
                },
            ],
        },
        {
            items: [
                { to: '/me', label: t('nav.profile'), icon: 'icon-user' },
                { to: '/admin', label: t('nav.admin'), icon: 'icon-settings', perm: 'admin.access' },
            ],
        },
    ]);

    const visibleGroups = computed(() =>
        groups.value.map((g) => ({ ...g, items: g.items.filter((i) => !i.perm || can(i.perm)) })).filter((g) => g.items.length > 0),
    );

    const onNav = () => {
        if (typeof window !== 'undefined' && window.innerWidth < 1024) store.toggleSidebar();
    };

    onMounted(() => setActiveDropdown());
    watch(
        () => route.path,
        () => setActiveDropdown(),
    );
    const setActiveDropdown = () => {
        const selector = document.querySelector('.sidebar ul a[href="' + route.path + '"]');
        if (!selector) return;
        selector.classList.add('active');
        document.querySelectorAll('.sidebar ul a.active').forEach((el) => {
            if (el !== selector) el.classList.remove('active');
        });
    };
</script>
