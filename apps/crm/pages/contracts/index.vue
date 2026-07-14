<template>
    <div>
        <g-page-header :title="$t('contracts.title')">
            <template #actions>
                <NuxtLink v-if="can('contracts.manage')" to="/contracts/new" class="btn btn-primary">
                    <icon-plus class="h-4 w-4 ltr:mr-1" />{{ $t('contracts.addContract') }}
                </NuxtLink>
            </template>
        </g-page-header>

        <div class="panel mb-4 !py-3">
            <div class="flex flex-wrap items-center gap-2">
                <input v-model="search" type="search" :placeholder="$t('common.search')" class="form-input w-full sm:w-auto sm:flex-1" @input="debounced" />
                <select v-model="statusFilter" class="form-select w-auto text-sm" @change="reload">
                    <option value="">{{ $t('common.status') }}: {{ $t('common.all') }}</option>
                    <option value="active">{{ $t('contracts.statusActive') }}</option>
                    <option value="completed">{{ $t('contracts.statusCompleted') }}</option>
                    <option value="draft">{{ $t('contracts.statusDraft') }}</option>
                    <option value="terminated">{{ $t('contracts.statusTerminated') }}</option>
                </select>
                <button type="button" class="btn btn-sm" :class="lowOnly ? 'btn-warning' : 'btn-outline-warning'" @click="toggleLow">{{ $t('contracts.lowRemaining', { n: 3 }) }}</button>
            </div>
        </div>

        <g-data-table
            :columns="columns"
            :rows="rows"
            :loading="loading"
            :error="error"
            :total="total"
            :page="page"
            row-clickable
            @retry="reload"
            @row-click="(r: Record<string, unknown>) => go(String(r.id))"
            @update:page="(p: number) => { page = p; reload(); }"
        >
            <template #cell-no="{ row }">
                <div class="font-mono text-xs font-semibold">{{ row.no }}</div>
                <div class="text-xs text-white-dark">{{ row.studentName }}</div>
            </template>
            <template #cell-progress="{ row }">
                <div class="flex items-center gap-2">
                    <div class="h-1.5 w-16 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                        <div class="h-full bg-primary" :style="{ width: pct(row) + '%' }" />
                    </div>
                    <span class="text-xs">{{ row.usedSessions }}/{{ Number(row.totalSessions) + Number(row.bonusSessions) }}</span>
                </div>
            </template>
            <template #cell-installments="{ row }">
                <span class="text-xs">{{ row.installmentsPaid }}/{{ row.installmentsTotal }}</span>
                <span v-if="row.hasOverdue" class="ml-1 text-danger">●</span>
            </template>
            <template #cell-price="{ row }">{{ money(Number(row.price) - Number(row.discount)) }}</template>
            <template #cell-status="{ row }">
                <g-status-badge :label="statusLabel(String(row.status))" :tone="statusTone(String(row.status))" />
            </template>
            <template #empty>
                <g-empty-state emoji="📄" :title="$t('students.noContracts')">
                    <template #action>
                        <NuxtLink v-if="can('contracts.manage')" to="/contracts/new" class="btn btn-primary">{{ $t('contracts.addContract') }}</NuxtLink>
                    </template>
                </g-empty-state>
            </template>
        </g-data-table>
    </div>
</template>

<script setup lang="ts">
    import type { ContractListItem } from '@gymcrm/api-client';
    import { formatCurrency } from '@gymcrm/i18n';

    definePageMeta({ permission: 'contracts.view' });

    const api = useApi();
    const { can } = useCan();
    const { t, locale } = useI18n();
    const router = useRouter();

    const rows = ref<ContractListItem[]>([]);
    const loading = ref(true);
    const error = ref('');
    const total = ref(0);
    const page = ref(1);
    const search = ref('');
    const statusFilter = ref('');
    const lowOnly = ref(false);

    const columns = computed(() => [
        { key: 'no', label: t('contracts.no') },
        { key: 'courseTypeName', label: t('contracts.courseType') },
        { key: 'progress', label: t('contracts.progress') },
        { key: 'installments', label: t('contracts.installments') },
        { key: 'price', label: t('contracts.price'), align: 'right' as const },
        { key: 'status', label: t('common.status') },
    ]);

    const money = (n: number) => formatCurrency(n, locale.value);
    const pct = (r: Record<string, unknown>) => Math.round((Number(r.usedSessions) / (Number(r.totalSessions) + Number(r.bonusSessions))) * 100);
    const statusLabel = (s: string) => t(`contracts.status${s.charAt(0).toUpperCase()}${s.slice(1)}`);
    const statusTone = (s: string) => (({ active: 'info', completed: 'success', draft: 'muted', terminated: 'danger', expired: 'warning' }) as const)[s] ?? 'muted';

    async function reload() {
        loading.value = true;
        error.value = '';
        try {
            const filters: Record<string, string> = {};
            if (statusFilter.value) filters.status = statusFilter.value;
            if (lowOnly.value) filters.lowRemaining = '3';
            const res = await api.contracts.list({ page: page.value, search: search.value, filters });
            rows.value = res.data;
            total.value = res.meta.total;
        } catch {
            error.value = t('errors.INTERNAL_ERROR');
        } finally {
            loading.value = false;
        }
    }
    let deb: ReturnType<typeof setTimeout>;
    const debounced = () => {
        clearTimeout(deb);
        deb = setTimeout(() => {
            page.value = 1;
            reload();
        }, 300);
    };
    const toggleLow = () => {
        lowOnly.value = !lowOnly.value;
        page.value = 1;
        reload();
    };
    const go = (id: string) => router.push(`/contracts/${id}`);
    onMounted(reload);
</script>
