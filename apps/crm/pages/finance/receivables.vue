<template>
    <div>
        <g-page-header :title="$t('finance.title')" />
        <div class="mb-4 flex gap-1 border-b border-[#e0e6ed] dark:border-[#191e3a]">
            <NuxtLink to="/finance" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('finance.ledger') }}</NuxtLink>
            <NuxtLink to="/finance/receivables" class="border-b-2 border-primary px-4 py-2 text-sm font-semibold text-primary">{{ $t('finance.receivables') }}</NuxtLink>
            <NuxtLink to="/finance/reports" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('finance.reports') }}</NuxtLink>
        </div>

        <!-- Aging 桶 -->
        <div class="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div v-for="b in bucketList" :key="b.key" class="panel !p-3 text-center" :class="b.tone">
                <div class="text-xs text-white-dark">{{ b.label }}</div>
                <div class="mt-1 text-lg font-bold">{{ money(b.amount) }}</div>
                <div class="text-xs text-white-dark">{{ b.count }}</div>
            </div>
        </div>

        <g-data-table :columns="columns" :rows="rows" :loading="loading" :error="error" @retry="load">
            <template #cell-studentName="{ row }">
                <div class="font-semibold">{{ row.studentName }}</div>
                <div class="font-mono text-xs text-white-dark">{{ row.contractNo }}</div>
            </template>
            <template #cell-dueDate="{ row }">
                <span :class="Number(row.overdueDays) > 0 ? 'text-danger' : ''">{{ fdate(String(row.dueDate)) }}</span>
                <span v-if="Number(row.overdueDays) > 0" class="ml-1 text-xs text-danger">{{ row.overdueDays }}d</span>
            </template>
            <template #cell-amount="{ row }"><span class="font-semibold">{{ money(Number(row.amount)) }}</span></template>
            <template #cell-actions="{ row }">
                <div class="flex justify-end gap-1">
                    <button v-if="can('finance.manage')" type="button" class="btn btn-sm btn-outline-success" @click="collect(String(row.id))">{{ $t('finance.collect') }}</button>
                    <button v-if="can('finance.void')" type="button" class="btn btn-sm btn-outline-warning" @click="waive(String(row.id))">{{ $t('finance.waive') }}</button>
                </div>
            </template>
            <template #empty><g-empty-state emoji="✅" :title="$t('dashboard.allClear')" /></template>
        </g-data-table>

        <collect-drawer v-model="showCollect" :installment-id="collectId" @done="load" />
    </div>
</template>

<script setup lang="ts">
    import type { ReceivableItem } from '@gymcrm/api-client';
    import { formatCurrency, formatDate } from '@gymcrm/i18n';

    definePageMeta({ permission: 'finance.view' });

    const api = useApi();
    const { can } = useCan();
    const { t, locale } = useI18n();
    const money = (n: number) => formatCurrency(n, locale.value);
    const fdate = (s: string) => formatDate(s);

    const rows = ref<ReceivableItem[]>([]);
    const buckets = ref<Record<string, { amount: number; count: number }>>({});
    const loading = ref(true);
    const error = ref('');
    const showCollect = ref(false);
    const collectId = ref('');

    const bucketList = computed(() => [
        { key: 'not_due', label: t('finance.notDue'), tone: '', ...(buckets.value.not_due ?? { amount: 0, count: 0 }) },
        { key: 'd1_30', label: '1–30d', tone: '!bg-warning/5', ...(buckets.value.d1_30 ?? { amount: 0, count: 0 }) },
        { key: 'd31_60', label: '31–60d', tone: '!bg-warning/10', ...(buckets.value.d31_60 ?? { amount: 0, count: 0 }) },
        { key: 'd61_90', label: '61–90d', tone: '!bg-danger/5', ...(buckets.value.d61_90 ?? { amount: 0, count: 0 }) },
        { key: 'd90_plus', label: '90d+', tone: '!bg-danger/10', ...(buckets.value.d90_plus ?? { amount: 0, count: 0 }) },
    ]);

    const columns = computed(() => [
        { key: 'studentName', label: t('students.colStudent') },
        { key: 'branchName', label: t('branches.title') },
        { key: 'dueDate', label: t('contracts.endDate') },
        { key: 'amount', label: t('finance.amount'), align: 'right' as const },
        { key: 'actions', label: '', align: 'right' as const },
    ]);

    async function load() {
        loading.value = true;
        error.value = '';
        try {
            const res = await api.finance.receivables();
            rows.value = res.items;
            buckets.value = res.buckets;
        } catch {
            error.value = t('errors.INTERNAL_ERROR');
        } finally {
            loading.value = false;
        }
    }
    const collect = (id: string) => {
        collectId.value = id;
        showCollect.value = true;
    };
    async function waive(id: string) {
        const reason = window.prompt(t('finance.voidReason'));
        if (!reason) return;
        await api.finance.waiveInstallment(id, reason);
        await load();
    }
    onMounted(load);
</script>
