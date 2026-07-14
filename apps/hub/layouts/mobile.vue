<template>
    <div class="min-h-screen bg-[#fafafa] font-nunito text-sm font-normal antialiased dark:bg-[#060818]">
        <!-- 手機殼容器：手機滿版、桌面置中窄版（docs/08-hub/00-overview.md） -->
        <div class="relative mx-auto flex min-h-screen w-full max-w-md flex-col bg-white shadow-lg dark:bg-[#0e1726]">
            <!-- Header -->
            <header
                class="sticky top-0 z-20 flex items-center justify-between border-b border-[#e0e6ed] bg-white px-4 py-3 dark:border-[#191e3a] dark:bg-[#0e1726]"
            >
                <div class="flex items-center gap-2">
                    <span class="grid h-8 w-8 place-content-center rounded-lg bg-primary text-base font-extrabold text-white">G</span>
                    <span class="text-base font-bold text-black dark:text-white">GymCRM Hub</span>
                </div>
                <!-- 頭像選單殼（T-1.10 起接 session / 切換檢視） -->
                <button
                    type="button"
                    class="grid h-9 w-9 place-content-center rounded-full bg-[#f1f2f3] text-[#506690] dark:bg-[#191e3a]"
                    aria-label="account menu"
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="8" r="4" />
                        <path d="M4 20c0-3.3 3.6-5 8-5s8 1.7 8 5" stroke-linecap="round" />
                    </svg>
                </button>
            </header>

            <!-- Content -->
            <main class="flex-1 overflow-y-auto px-4 pb-24 pt-4">
                <NuxtPage />
            </main>

            <!-- Bottom tab bar（佔位；T-1.10 接 i18n 與路由）-->
            <nav
                class="fixed bottom-0 left-1/2 z-20 w-full max-w-md -translate-x-1/2 border-t border-[#e0e6ed] bg-white pb-[env(safe-area-inset-bottom)] dark:border-[#191e3a] dark:bg-[#0e1726]"
            >
                <div class="grid grid-cols-4">
                    <NuxtLink to="/" class="flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-primary">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M3 10.5 12 3l9 7.5" stroke-linecap="round" stroke-linejoin="round" />
                            <path d="M5 9.5V21h14V9.5" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                        <span class="text-[11px] font-semibold">Home</span>
                    </NuxtLink>
                    <span class="flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[#888ea8]">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M4 12h2m12 0h2M8 7v10M16 7v10" stroke-linecap="round" />
                            <rect x="6" y="9" width="4" height="6" rx="1" />
                            <rect x="14" y="9" width="4" height="6" rx="1" />
                        </svg>
                        <span class="text-[11px]">Training</span>
                    </span>
                    <span class="flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[#888ea8]">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="9" cy="8" r="3.5" />
                            <path d="M2.5 20c0-3 2.9-4.5 6.5-4.5s6.5 1.5 6.5 4.5" stroke-linecap="round" />
                            <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20c0-2.6-2.1-4-5-4.4" stroke-linecap="round" />
                        </svg>
                        <span class="text-[11px]">Coaches</span>
                    </span>
                    <span class="flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[#888ea8]">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="8" r="4" />
                            <path d="M4 20c0-3.3 3.6-5 8-5s8 1.7 8 5" stroke-linecap="round" />
                        </svg>
                        <span class="text-[11px]">Me</span>
                    </span>
                </div>
            </nav>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { onMounted } from 'vue';
    import appSetting from '@/app-setting';

    const { setLocale } = useI18n();
    onMounted(() => {
        appSetting.init(setLocale);
    });
</script>
