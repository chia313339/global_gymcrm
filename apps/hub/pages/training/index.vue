<template>
    <div class="space-y-4">
        <h1 class="text-lg font-bold">{{ $t('nav.training') }}</h1>
        <div class="flex gap-1 overflow-x-auto pb-1">
            <button v-for="f in filters" :key="f.key" type="button" class="whitespace-nowrap rounded-full px-3 py-1 text-xs" :class="filter === f.key ? 'bg-primary text-white' : 'bg-gray-100 text-white-dark dark:bg-[#1a2941]'" @click="setFilter(f.key)">{{ f.label }}</button>
        </div>

        <div v-if="loading" class="space-y-2"><div v-for="i in 4" :key="i" class="h-16 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" /></div>
        <div v-else-if="sessions.length" class="space-y-2">
            <NuxtLink v-for="s in sessions" :key="s.id" :to="`/training/${s.id}`" class="block rounded-2xl border border-[#e0e6ed] p-3 dark:border-[#191e3a]">
                <div class="flex items-center justify-between">
                    <div>
                        <div class="text-sm font-semibold">{{ fdate(s.startAt, true) }}</div>
                        <div class="text-xs text-white-dark">{{ s.courseTypeName }} · {{ s.coachName }}</div>
                    </div>
                    <div class="text-right">
                        <span class="rounded-full px-2 py-0.5 text-xs" :class="statusCls(s.status)">{{ bkLabel(s.status) }}</span>
                        <div v-if="s.status === 'completed'" class="mt-1 text-xs">{{ s.signed ? '✍️' : (viewReadonly ? '' : '🔴') }} <span v-if="s.rating">★{{ s.rating }}</span></div>
                    </div>
                </div>
            </NuxtLink>
        </div>
        <div v-else class="py-12 text-center text-white-dark">{{ $t('common.noData') }}</div>
    </div>
</template>

<script setup lang="ts">
    import { formatDate } from '@gymcrm/i18n';

    definePageMeta({ layout: 'mobile' });
    const api = useApi();
    const { t } = useI18n();
    const fdate = (s: string, wt = false) => formatDate(s, { withTime: wt });

    const filter = ref<'all' | 'completed' | 'unsigned' | 'scheduled'>('all');
    const sessions = ref<{ id: string; startAt: string; courseTypeName: string; coachName: string; status: string; signed: boolean; rating?: number }[]>([]);
    const loading = ref(true);
    const viewReadonly = ref(false);

    const filters = computed(() => [
        { key: 'all' as const, label: t('hub.tabAll') },
        { key: 'completed' as const, label: t('hub.tabDone') },
        { key: 'unsigned' as const, label: t('hub.tabUnsigned') },
        { key: 'scheduled' as const, label: t('hub.tabScheduled') },
    ]);
    const bkLabel = (s: string) => t(`booking.status${s.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')}`);
    const statusCls = (s: string) => (({ scheduled: 'bg-info/10 text-info', completed: 'bg-success/10 text-success', no_show: 'bg-danger/10 text-danger', cancelled: 'bg-gray-100 text-gray-500' }) as Record<string, string>)[s] ?? '';

    async function load() {
        loading.value = true;
        try {
            const ctx = await api.hub.context();
            viewReadonly.value = ctx.viewing.readonly;
            sessions.value = await api.hub.sessions({ filter: filter.value });
        } finally {
            loading.value = false;
        }
    }
    const setFilter = (f: typeof filter.value) => {
        filter.value = f;
        load();
    };
    onMounted(load);
</script>
