<template>
    <div>
        <g-page-header :title="$t('performance.title')">
            <template #actions>
                <button type="button" class="btn btn-sm" :class="sortKey === 'arOverdue' ? 'btn-danger' : 'btn-outline-danger'" @click="setSort('arOverdue')">{{ $t('performance.arOverdue') }} ▼</button>
            </template>
        </g-page-header>
        <div class="mb-4 flex gap-1 border-b border-[#e0e6ed] dark:border-[#191e3a]">
            <NuxtLink v-if="can('performance.view_org')" to="/performance" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('performance.overview') }}</NuxtLink>
            <NuxtLink to="/performance/branches" class="border-b-2 border-primary px-4 py-2 text-sm font-semibold text-primary">{{ $t('performance.branches') }}</NuxtLink>
            <NuxtLink to="/performance/coaches" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('performance.coaches') }}</NuxtLink>
        </div>

        <div class="panel overflow-x-auto">
            <table class="w-full text-sm">
                <thead><tr class="text-left text-xs uppercase text-white-dark">
                    <th class="py-2"></th><th>{{ $t('branches.title') }}</th>
                    <th class="text-right">{{ $t('performance.revenue') }}</th>
                    <th class="text-right">{{ $t('performance.completedSessions') }}</th>
                    <th class="text-right">{{ $t('branches.activeStudents') }}</th>
                    <th class="text-right">{{ $t('performance.noShowRate') }}</th>
                    <th class="text-right">{{ $t('performance.arOverdue') }}</th>
                </tr></thead>
                <tbody>
                    <tr v-for="(b, i) in sorted" :key="b.branchId" class="border-t border-[#e0e6ed] dark:border-[#191e3a]">
                        <td class="py-2 text-lg">{{ ['🥇', '🥈', '🥉'][i] ?? '' }}</td>
                        <td class="font-semibold">{{ b.branchName }}</td>
                        <td class="text-right">{{ money(b.revenue) }}</td>
                        <td class="text-right">{{ b.completedSessions }}</td>
                        <td class="text-right">{{ b.activeStudents }}</td>
                        <td class="text-right">{{ b.noShowRate }}%</td>
                        <td class="text-right font-semibold" :class="b.arOverdue > 0 ? 'text-danger' : ''">{{ money(b.arOverdue) }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>

<script setup lang="ts">
    import type { BranchPerf } from '@gymcrm/api-client';
    import { formatCurrency } from '@gymcrm/i18n';
    import { usePeriod } from '~/composables/usePeriod';

    definePageMeta({ permission: ['performance.view_branch', 'performance.view_org'] });
    const api = useApi();
    const { can } = useCan();
    const { locale } = useI18n();
    const money = (n: number) => formatCurrency(n, locale.value);

    const rows = ref<BranchPerf[]>([]);
    const sortKey = ref<keyof BranchPerf>('revenue');
    const sorted = computed(() => [...rows.value].sort((a, b) => Number(b[sortKey.value]) - Number(a[sortKey.value])));
    const setSort = (k: keyof BranchPerf) => (sortKey.value = k);

    onMounted(async () => {
        rows.value = await api.performance.byBranch(usePeriod('quarter'));
    });
</script>
