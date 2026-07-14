<template>
    <div>
        <g-page-header :title="$t('performance.title')" />
        <div class="mb-4 flex gap-1 border-b border-[#e0e6ed] dark:border-[#191e3a]">
            <NuxtLink v-if="can('performance.view_org')" to="/performance" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('performance.overview') }}</NuxtLink>
            <NuxtLink v-if="can(['performance.view_branch', 'performance.view_org'])" to="/performance/branches" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('performance.branches') }}</NuxtLink>
            <NuxtLink to="/performance/coaches" class="border-b-2 border-primary px-4 py-2 text-sm font-semibold text-primary">{{ $t('performance.coaches') }}</NuxtLink>
        </div>

        <div class="panel overflow-x-auto">
            <table class="w-full text-sm">
                <thead><tr class="text-left text-xs uppercase text-white-dark">
                    <th class="py-2"></th><th>{{ $t('nav.coaches') }}</th>
                    <th class="text-right">{{ $t('performance.completedSessions') }}</th>
                    <th class="text-right">{{ $t('performance.taughtHours') }}</th>
                    <th class="text-right">{{ $t('performance.newContracts') }}</th>
                    <th class="text-right">{{ $t('performance.rating') }}</th>
                    <th class="text-right">{{ $t('training.noRecord') }}</th>
                </tr></thead>
                <tbody>
                    <tr v-for="(c, i) in rows" :key="c.coachId" class="border-t border-[#e0e6ed] dark:border-[#191e3a]">
                        <td class="py-2 text-lg">{{ ['🥇', '🥈', '🥉'][i] ?? '' }}</td>
                        <td class="font-semibold">{{ c.coachName }}<div class="text-xs font-normal text-white-dark">{{ c.branchNames.join(', ') }}</div></td>
                        <td class="text-right font-semibold">{{ c.completedSessions }}</td>
                        <td class="text-right">{{ c.taughtHours }}h</td>
                        <td class="text-right">{{ c.newContracts }} · {{ money(c.newContractAmount) }}</td>
                        <td class="text-right">{{ c.avgRating !== null ? `★ ${c.avgRating}` : '—' }}</td>
                        <td class="text-right" :class="c.missingRecords > 0 ? 'text-warning' : ''">{{ c.missingRecords }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>

<script setup lang="ts">
    import type { CoachPerf } from '@gymcrm/api-client';
    import { formatCurrency } from '@gymcrm/i18n';
    import { usePeriod } from '~/composables/usePeriod';

    definePageMeta({ permission: ['performance.view_own', 'performance.view_branch', 'performance.view_org'] });
    const api = useApi();
    const { can } = useCan();
    const { locale } = useI18n();
    const money = (n: number) => formatCurrency(n, locale.value);
    const rows = ref<CoachPerf[]>([]);
    onMounted(async () => {
        rows.value = await api.performance.byCoach(usePeriod('quarter'));
    });
</script>
