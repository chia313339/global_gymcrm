<template>
    <div>
        <g-page-header :title="$t('finance.title')" />
        <div class="mb-4 flex gap-1 border-b border-[#e0e6ed] dark:border-[#191e3a]">
            <NuxtLink to="/finance" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('finance.ledger') }}</NuxtLink>
            <NuxtLink to="/finance/receivables" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('finance.receivables') }}</NuxtLink>
            <NuxtLink to="/finance/reports" class="border-b-2 border-primary px-4 py-2 text-sm font-semibold text-primary">{{ $t('finance.reports') }}</NuxtLink>
        </div>

        <div class="panel mb-5">
            <h2 class="mb-3 text-base font-semibold">{{ $t('finance.monthlyReport') }}</h2>
            <client-only><apexchart type="bar" height="300" :options="chartOptions" :series="series" /></client-only>
        </div>

        <div class="panel overflow-x-auto">
            <table class="w-full text-sm">
                <thead><tr class="text-left text-xs uppercase text-white-dark"><th class="py-2">{{ $t('common.month') }}</th><th>{{ $t('branches.title') }}</th><th class="text-right">{{ $t('finance.income') }}</th><th class="text-right">{{ $t('finance.expense') }}</th><th class="text-right">{{ $t('finance.net') }}</th><th class="text-right">{{ $t('performance.newContracts') }}</th></tr></thead>
                <tbody>
                    <tr v-for="(r, i) in report" :key="i" class="border-t border-[#e0e6ed] dark:border-[#191e3a]">
                        <td class="py-2">{{ r.month }}</td><td>{{ r.branchName }}</td>
                        <td class="text-right text-success">{{ money(r.income) }}</td>
                        <td class="text-right text-danger">{{ money(r.expense) }}</td>
                        <td class="text-right font-semibold">{{ money(r.net) }}</td>
                        <td class="text-right">{{ money(r.newContractAmount) }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { formatCurrency } from '@gymcrm/i18n';

    definePageMeta({ permission: 'finance.view' });
    const api = useApi();
    const { t, locale } = useI18n();
    const money = (n: number) => formatCurrency(n, locale.value);

    const report = ref<{ month: string; branchName: string; income: number; expense: number; net: number; newContractAmount: number }[]>([]);

    const byMonth = computed(() => {
        const m = new Map<string, { income: number; expense: number }>();
        for (const r of report.value) {
            const cur = m.get(r.month) ?? { income: 0, expense: 0 };
            cur.income += r.income;
            cur.expense += r.expense;
            m.set(r.month, cur);
        }
        return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    });
    const series = computed(() => [
        { name: t('finance.income'), data: byMonth.value.map(([, v]) => v.income) },
        { name: t('finance.expense'), data: byMonth.value.map(([, v]) => v.expense) },
    ]);
    const chartOptions = computed(() => ({
        chart: { toolbar: { show: false }, fontFamily: 'inherit', stacked: false },
        colors: ['#00ab55', '#e7515a'],
        plotOptions: { bar: { columnWidth: '55%', borderRadius: 4 } },
        dataLabels: { enabled: false },
        xaxis: { categories: byMonth.value.map(([m]) => m.slice(5)) },
        yaxis: { labels: { formatter: (v: number) => `${Math.round(v / 1000)}k` } },
        grid: { borderColor: '#e0e6ed' },
        legend: { position: 'top' },
    }));

    onMounted(async () => {
        report.value = (await api.finance.monthlyReport(6)).rows;
    });
</script>
