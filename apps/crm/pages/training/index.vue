<template>
    <div>
        <g-page-header :title="$t('training.title')" />
        <div class="panel mb-4 !py-3">
            <div class="flex flex-wrap items-center gap-2">
                <input v-model="search" type="search" :placeholder="$t('common.search')" class="form-input w-full sm:w-auto sm:flex-1" @input="debounced" />
                <button type="button" class="btn btn-sm" :class="noRecordOnly ? 'btn-warning' : 'btn-outline-warning'" @click="toggleNoRecord">{{ $t('training.noRecord') }}</button>
            </div>
        </div>

        <g-data-table :columns="columns" :rows="rows" :loading="loading" :error="error" :total="total" :page="page" row-clickable @retry="reload" @row-click="(r: Record<string, unknown>) => go(r)" @update:page="(p: number) => { page = p; reload(); }">
            <template #cell-date="{ row }">{{ fdate(String((row.booking as any).startAt), true) }}</template>
            <template #cell-summary="{ row }">
                <span v-if="row.summary" class="text-xs">{{ row.summary }}</span>
                <span v-else class="text-xs text-warning">{{ $t('training.noRecord') }}</span>
            </template>
            <template #cell-rating="{ row }"><span v-if="row.rating">★ {{ row.rating }}</span></template>
            <template #cell-signed="{ row }">{{ (row.booking as any).signed ? '✍️' : '—' }}</template>
        </g-data-table>
    </div>
</template>

<script setup lang="ts">
    import type { TrainingListItem } from '@gymcrm/api-client';
    import { formatDate } from '@gymcrm/i18n';

    definePageMeta({ permission: 'training.view' });
    const api = useApi();
    const router = useRouter();
    const { t } = useI18n();

    const rows = ref<TrainingListItem[]>([]);
    const loading = ref(true);
    const error = ref('');
    const total = ref(0);
    const page = ref(1);
    const search = ref('');
    const noRecordOnly = ref(false);
    const fdate = (s: string, wt = false) => formatDate(s, { withTime: wt });

    const columns = computed(() => [
        { key: 'date', label: t('common.date') },
        { key: 'studentName', label: t('students.colStudent') },
        { key: 'coachName', label: t('booking.coach') },
        { key: 'summary', label: t('training.title') },
        { key: 'rating', label: t('training.feedback') },
        { key: 'signed', label: '✍️' },
    ]);

    async function reload() {
        loading.value = true;
        error.value = '';
        try {
            const res = await api.training.list({ page: page.value, search: search.value, filters: noRecordOnly.value ? { noRecord: 'true' } : undefined });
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
    const toggleNoRecord = () => {
        noRecordOnly.value = !noRecordOnly.value;
        page.value = 1;
        reload();
    };
    const go = (r: Record<string, unknown>) => router.push(`/training/${(r.booking as { id: string }).id}`);
    onMounted(reload);
</script>
