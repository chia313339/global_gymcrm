<template>
    <div>
        <g-page-header :title="$t('staff.title')">
            <template #actions>
                <button v-if="can('staff.manage')" type="button" class="btn btn-primary" @click="openCreate"><icon-plus class="h-4 w-4 ltr:mr-1" />{{ $t('staff.addStaff') }}</button>
            </template>
        </g-page-header>

        <g-data-table :columns="columns" :rows="rows" :loading="loading" :error="error" row-clickable @retry="load" @row-click="(r: Record<string, unknown>) => go(String(r.id))">
            <template #cell-name="{ row }">
                <div class="flex items-center gap-2">
                    <span class="grid h-8 w-8 place-content-center rounded-full text-xs font-bold text-white" :style="{ background: row.calendarColor }">{{ String(row.name).slice(0, 1) }}</span>
                    <div><div class="font-semibold">{{ row.name }}</div><div class="text-xs text-white-dark">{{ row.email }}</div></div>
                </div>
            </template>
            <template #cell-roles="{ row }">
                <div class="flex flex-wrap gap-1">
                    <span v-for="a in (row.assignments as any[])" :key="a.id" class="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{{ roleName(a.roleKey) }}{{ a.branchId ? ` · ${branchName(a.branchId)}` : '' }}</span>
                </div>
            </template>
            <template #cell-status="{ row }"><g-status-badge :label="statusLabel(String(row.status))" :tone="statusTone(String(row.status))" /></template>
        </g-data-table>

        <staff-form-drawer v-model="showDrawer" @saved="load" />
    </div>
</template>

<script setup lang="ts">
    import type { StaffWithRoles } from '@gymcrm/api-client';

    definePageMeta({ permission: 'staff.view' });
    const api = useApi();
    const router = useRouter();
    const { can } = useCan();
    const { t } = useI18n();

    const rows = ref<StaffWithRoles[]>([]);
    const loading = ref(true);
    const error = ref('');
    const branches = ref<Record<string, string>>({});
    const roleNames = ref<Record<string, string>>({});
    const showDrawer = ref(false);

    const columns = computed(() => [
        { key: 'name', label: t('common.name') },
        { key: 'roles', label: t('staff.roles') },
        { key: 'status', label: t('common.status') },
    ]);
    const branchName = (id: string) => branches.value[id] ?? '';
    const roleName = (key: string) => roleNames.value[key] ?? key;
    const statusLabel = (s: string) => (s === 'active' ? t('students.statusActive') : t(`staff.status${s.charAt(0).toUpperCase()}${s.slice(1)}`));
    const statusTone = (s: string) => (({ active: 'success', invited: 'info', suspended: 'warning', left: 'muted' }) as const)[s] ?? 'muted';

    async function load() {
        loading.value = true;
        error.value = '';
        try {
            rows.value = (await api.staff.list({ pageSize: 100 })).data;
        } catch {
            error.value = t('errors.INTERNAL_ERROR');
        } finally {
            loading.value = false;
        }
    }
    const openCreate = () => (showDrawer.value = true);
    const go = (id: string) => router.push(`/staff/${id}`);
    onMounted(async () => {
        branches.value = Object.fromEntries((await api.branches.list()).data.map((b) => [b.id, b.name]));
        roleNames.value = Object.fromEntries((await api.roles.list()).map((r) => [r.key, r.name]));
        await load();
    });
</script>
