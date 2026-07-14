<template>
    <div>
        <g-page-header :title="$t('booking.title')">
            <template #actions>
                <NuxtLink to="/booking" class="btn btn-outline-primary btn-sm">{{ $t('booking.calendar') }}</NuxtLink>
            </template>
        </g-page-header>

        <div class="panel mb-4 !py-3">
            <div class="flex flex-wrap items-center gap-2">
                <input v-model="dateFrom" type="date" class="form-input w-auto text-sm" @change="reload" />
                <input v-model="dateTo" type="date" class="form-input w-auto text-sm" @change="reload" />
                <button type="button" class="btn btn-sm" :class="unsignedOnly ? 'btn-warning' : 'btn-outline-warning'" @click="toggleUnsigned">✍️ {{ $t('students.tabSignatures') }}</button>
            </div>
        </div>

        <g-data-table :columns="columns" :rows="rows" :loading="loading" :error="error" @retry="reload">
            <template #cell-startAt="{ row }">{{ fdate(String(row.startAt), true) }}</template>
            <template #cell-studentNames="{ row }">{{ (row.studentNames as string[]).join(', ') }}</template>
            <template #cell-status="{ row }"><g-status-badge :label="bkLabel(String(row.status))" :tone="bkTone(String(row.status))" /></template>
            <template #cell-signed="{ row }">
                <span v-if="row.status === 'completed'">{{ row.signed ? '✍️' : '—' }}</span>
            </template>
        </g-data-table>
    </div>
</template>

<script setup lang="ts">
    import type { BookingListItem } from '@gymcrm/api-client';
    import { formatDate } from '@gymcrm/i18n';

    definePageMeta({ permission: 'booking.view' });
    const api = useApi();
    const route = useRoute();
    const { t } = useI18n();

    const rows = ref<BookingListItem[]>([]);
    const loading = ref(true);
    const error = ref('');
    const monthStart = new Date();
    monthStart.setDate(monthStart.getDate() - 7);
    const dateFrom = ref(monthStart.toISOString().slice(0, 10));
    const dateTo = ref(new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
    const unsignedOnly = ref(route.query.signed === 'no');

    const fdate = (s: string, wt = false) => formatDate(s, { withTime: wt });
    const bkLabel = (s: string) => t(`booking.status${s.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')}`);
    const bkTone = (s: string) => (({ scheduled: 'info', completed: 'success', no_show: 'danger', cancelled: 'muted' }) as const)[s] ?? 'muted';

    const columns = computed(() => [
        { key: 'startAt', label: t('common.date') },
        { key: 'studentNames', label: t('students.colStudent') },
        { key: 'coachName', label: t('booking.coach') },
        { key: 'courseTypeName', label: t('contracts.courseType') },
        { key: 'status', label: t('common.status') },
        { key: 'signed', label: '✍️' },
    ]);

    async function reload() {
        loading.value = true;
        error.value = '';
        try {
            const res = await api.bookings.list({ dateFrom: dateFrom.value, dateTo: dateTo.value, pageSize: 100, filters: unsignedOnly.value ? { signed: 'no' } : undefined, sort: 'startAt:desc' });
            rows.value = res.data;
        } catch {
            error.value = t('errors.INTERNAL_ERROR');
        } finally {
            loading.value = false;
        }
    }
    const toggleUnsigned = () => {
        unsignedOnly.value = !unsignedOnly.value;
        reload();
    };
    onMounted(reload);
</script>
