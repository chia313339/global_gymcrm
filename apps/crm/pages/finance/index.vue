<template>
    <div>
        <g-page-header :title="$t('finance.title')" />
        <div class="mb-4 flex gap-1 border-b border-[#e0e6ed] dark:border-[#191e3a]">
            <NuxtLink to="/finance" class="border-b-2 border-primary px-4 py-2 text-sm font-semibold text-primary">{{ $t('finance.ledger') }}</NuxtLink>
            <NuxtLink to="/finance/receivables" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('finance.receivables') }}</NuxtLink>
            <NuxtLink to="/finance/reports" class="border-b-2 border-transparent px-4 py-2 text-sm font-semibold text-white-dark">{{ $t('finance.reports') }}</NuxtLink>
        </div>

        <div class="mb-4 grid grid-cols-3 gap-4">
            <g-stat-card :label="$t('finance.income')" :value="money(summary.income)" tone="success" />
            <g-stat-card :label="$t('finance.expense')" :value="money(summary.expense)" tone="danger" />
            <g-stat-card :label="$t('finance.net')" :value="money(summary.net)" />
        </div>

        <div class="panel mb-4 !py-3">
            <div class="flex flex-wrap items-center gap-2">
                <input v-model="dateFrom" type="date" class="form-input w-auto text-sm" @change="reload" />
                <input v-model="dateTo" type="date" class="form-input w-auto text-sm" @change="reload" />
                <button v-if="can('finance.manage')" type="button" class="btn btn-primary btn-sm ltr:ml-auto" @click="showEntry = true"><icon-plus class="h-4 w-4 ltr:mr-1" />{{ $t('finance.addEntry') }}</button>
            </div>
        </div>

        <g-data-table :columns="columns" :rows="rows" :loading="loading" :error="error" @retry="reload">
            <template #cell-no="{ row }"><span class="font-mono text-xs">{{ row.no }}</span></template>
            <template #cell-amount="{ row }">
                <span :class="row.kind === 'income' ? 'text-success' : 'text-danger'" class="font-semibold">
                    {{ row.kind === 'income' ? '+' : '-' }}{{ money(Number(row.amount)) }}
                </span>
            </template>
            <template #cell-status="{ row }">
                <span v-if="row.status === 'voided'" class="text-xs text-danger line-through">{{ $t('finance.voided') }}</span>
                <button v-else-if="can('finance.void')" type="button" class="btn btn-sm btn-outline-danger" @click.stop="voidEntry(String(row.id))">{{ $t('finance.void') }}</button>
                <span v-else />
            </template>
            <template #card="{ row }">
                <div class="flex items-center justify-between">
                    <div><div class="font-semibold">{{ row.categoryName }}</div><div class="text-xs text-white-dark">{{ row.date }} · {{ row.note }}</div></div>
                    <span :class="row.kind === 'income' ? 'text-success' : 'text-danger'" class="font-semibold">{{ row.kind === 'income' ? '+' : '-' }}{{ money(Number(row.amount)) }}</span>
                </div>
            </template>
        </g-data-table>

        <g-drawer v-model="showEntry" :title="$t('finance.addEntry')">
            <div class="space-y-3">
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.date') }}</label><input v-model="entry.date" type="date" class="form-input" /></div>
                <div class="flex gap-2">
                    <button type="button" class="btn flex-1" :class="entry.kind === 'income' ? 'btn-success' : 'btn-outline-success'" @click="entry.kind = 'income'">{{ $t('finance.income') }}</button>
                    <button type="button" class="btn flex-1" :class="entry.kind === 'expense' ? 'btn-danger' : 'btn-outline-danger'" @click="entry.kind = 'expense'">{{ $t('finance.expense') }}</button>
                </div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('finance.category') }}</label>
                    <select v-model="entry.categoryId" class="form-select"><option v-for="c in categoriesFor" :key="c.id" :value="c.id">{{ c.name }}</option></select>
                </div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('finance.amount') }}</label><input v-model.number="entry.amount" type="number" min="1" class="form-input" /></div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.note') }}</label><input v-model="entry.note" type="text" class="form-input" /></div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('branches.title') }}</label>
                    <select v-model="entry.branchId" class="form-select"><option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option></select>
                </div>
            </div>
            <template #footer>
                <div class="flex justify-end gap-2">
                    <button type="button" class="btn btn-outline-primary" @click="showEntry = false">{{ $t('common.cancel') }}</button>
                    <button type="button" class="btn btn-primary" @click="saveEntry">{{ $t('common.save') }}</button>
                </div>
            </template>
        </g-drawer>
    </div>
</template>

<script setup lang="ts">
    import { formatCurrency } from '@gymcrm/i18n';
    import type { LedgerCategory } from '@gymcrm/schemas';

    definePageMeta({ permission: 'finance.view' });

    const api = useApi();
    const { can } = useCan();
    const { t, locale } = useI18n();
    const money = (n: number) => formatCurrency(n, locale.value);

    const rows = ref<Record<string, unknown>[]>([]);
    const summary = ref({ income: 0, expense: 0, net: 0 });
    const loading = ref(true);
    const error = ref('');
    const monthStart = new Date();
    monthStart.setDate(1);
    const dateFrom = ref(monthStart.toISOString().slice(0, 10));
    const dateTo = ref(new Date().toISOString().slice(0, 10));

    const categories = ref<LedgerCategory[]>([]);
    const branches = ref<{ id: string; name: string }[]>([]);
    const showEntry = ref(false);
    const entry = ref({ date: dateTo.value, kind: 'income' as 'income' | 'expense', categoryId: '', amount: 0, note: '', branchId: '' });
    const categoriesFor = computed(() => categories.value.filter((c) => c.kind === entry.value.kind && c.active));
    watch(() => entry.value.kind, () => { entry.value.categoryId = categoriesFor.value[0]?.id ?? ''; });

    const columns = computed(() => [
        { key: 'no', label: t('finance.ledger') },
        { key: 'date', label: t('common.date') },
        { key: 'categoryName', label: t('finance.category') },
        { key: 'note', label: t('common.note') },
        { key: 'amount', label: t('finance.amount'), align: 'right' as const },
        { key: 'status', label: '' },
    ]);

    async function reload() {
        loading.value = true;
        error.value = '';
        try {
            const res = await api.finance.ledger({ dateFrom: dateFrom.value, dateTo: dateTo.value, pageSize: 100 });
            rows.value = res.data as unknown as Record<string, unknown>[];
            summary.value = res.summary;
        } catch {
            error.value = t('errors.INTERNAL_ERROR');
        } finally {
            loading.value = false;
        }
    }
    async function voidEntry(id: string) {
        const reason = window.prompt(t('finance.voidReason'));
        if (!reason) return;
        await api.finance.void(id, reason);
        await reload();
    }
    async function saveEntry() {
        await api.finance.record(entry.value);
        showEntry.value = false;
        entry.value = { date: dateTo.value, kind: 'income', categoryId: categoriesFor.value[0]?.id ?? '', amount: 0, note: '', branchId: branches.value[0]?.id ?? '' };
        await reload();
    }
    onMounted(async () => {
        categories.value = await api.finance.categories();
        branches.value = (await api.branches.list()).data.map((b) => ({ id: b.id, name: b.name }));
        entry.value.categoryId = categoriesFor.value[0]?.id ?? '';
        entry.value.branchId = branches.value[0]?.id ?? '';
        await reload();
    });
</script>
