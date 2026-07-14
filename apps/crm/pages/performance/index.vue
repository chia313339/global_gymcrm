<template>
    <div>
        <g-page-header :title="$t('performance.title')">
            <template #actions>
                <select v-model="period" class="form-select w-auto text-sm" @change="load">
                    <option value="month">{{ $t('performance.thisMonth') }}</option>
                    <option value="lastMonth">{{ $t('performance.lastMonth') }}</option>
                    <option value="quarter">{{ $t('performance.thisQuarter') }}</option>
                </select>
            </template>
        </g-page-header>

        <div class="mb-4 flex gap-1 border-b border-[#e0e6ed] dark:border-[#191e3a]">
            <NuxtLink v-if="can('performance.view_org')" to="/performance" class="border-b-2 border-primary px-4 py-2 text-sm font-semibold text-primary">{{ $t('performance.overview') }}</NuxtLink>
            <NuxtLink to="/performance/branches" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('performance.branches') }}</NuxtLink>
            <NuxtLink to="/performance/coaches" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('performance.coaches') }}</NuxtLink>
        </div>

        <div v-if="summary" class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <g-stat-card :label="$t('performance.revenue')" :value="money(summary.revenue)" />
            <g-stat-card :label="$t('performance.newContracts')" :value="summary.newContracts" :hint="money(summary.newContractAmount)" />
            <g-stat-card :label="$t('performance.completedSessions')" :value="summary.completedSessions" />
            <g-stat-card :label="$t('students.title')" :value="summary.activeStudents" />
            <g-stat-card :label="$t('performance.arOverdue')" :value="money(summary.arOverdue)" :tone="summary.arOverdue > 0 ? 'danger' : 'default'" />
            <g-stat-card :label="$t('performance.rating')" :value="summary.avgRating !== null ? `★ ${summary.avgRating}` : '—'" tone="warning" />
        </div>
    </div>
</template>

<script setup lang="ts">
    import { formatCurrency } from '@gymcrm/i18n';
    import { usePeriod } from '~/composables/usePeriod';

    definePageMeta({ permission: 'performance.view_org' });
    const api = useApi();
    const { can } = useCan();
    const { t, locale } = useI18n();
    const money = (n: number) => formatCurrency(n, locale.value);

    const period = ref<'month' | 'lastMonth' | 'quarter'>('month');
    const summary = ref<Awaited<ReturnType<typeof api.performance.orgSummary>> | null>(null);

    async function load() {
        summary.value = await api.performance.orgSummary(usePeriod(period.value));
    }
    onMounted(load);
</script>
