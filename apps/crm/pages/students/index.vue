<template>
    <div>
        <g-page-header :title="$t('students.title')">
            <template #actions>
                <button v-if="can('students.manage')" type="button" class="btn btn-primary" @click="openCreate">
                    <icon-plus class="h-4 w-4 ltr:mr-1" />{{ $t('students.addStudent') }}
                </button>
            </template>
        </g-page-header>

        <!-- 篩選 -->
        <div class="panel mb-4 !py-3">
            <div class="flex flex-wrap items-center gap-2">
                <input v-model="search" type="search" :placeholder="$t('common.search')" class="form-input w-full sm:w-auto sm:flex-1" @input="debouncedReload" />
                <select v-model="statusFilter" class="form-select w-auto text-sm" @change="reload">
                    <option value="">{{ $t('common.status') }}: {{ $t('common.all') }}</option>
                    <option value="trial">{{ $t('students.statusTrial') }}</option>
                    <option value="active">{{ $t('students.statusActive') }}</option>
                    <option value="paused">{{ $t('students.statusPaused') }}</option>
                    <option value="churned">{{ $t('students.statusChurned') }}</option>
                </select>
            </div>
        </div>

        <g-data-table
            :columns="columns"
            :rows="rows"
            :loading="loading"
            :error="error"
            :total="total"
            :page="page"
            :page-size="20"
            row-clickable
            @retry="reload"
            @row-click="(r: Record<string, unknown>) => go(String(r.id))"
            @update:page="(p: number) => { page = p; reload(); }"
        >
            <template #cell-name="{ row }">
                <div class="flex items-center gap-2">
                    <span class="grid h-8 w-8 shrink-0 place-content-center rounded-full bg-primary/10 text-xs font-bold text-primary">{{ String(row.name).slice(0, 1) }}</span>
                    <div>
                        <div class="font-semibold">{{ row.name }}</div>
                        <div class="text-xs text-white-dark">{{ row.email }}</div>
                    </div>
                    <span v-if="row.churnRisk" class="ml-1" :title="$t('students.churnRisk')">⚠️</span>
                </div>
            </template>
            <template #cell-status="{ row }">
                <g-status-badge :label="statusLabel(String(row.status))" :tone="statusTone(String(row.status))" />
            </template>
            <template #cell-remainingSessions="{ row }">
                <span class="font-semibold">{{ $t('common.sessions', { count: Number(row.remainingSessions) }) }}</span>
            </template>
            <template #cell-primaryBranchId="{ row }">{{ branchName(String(row.primaryBranchId)) }}</template>
            <template #cell-hubStatus="{ row }">
                <span class="text-xs" :class="row.hubStatus === 'activated' ? 'text-success' : 'text-white-dark'">
                    {{ row.hubStatus === 'activated' ? $t('students.hubActivated') : $t('students.hubNotInvited') }}
                </span>
            </template>
            <template #empty>
                <g-empty-state emoji="🧑‍🤝‍🧑" :title="$t('students.emptyTitle')" :description="$t('students.emptyDesc')">
                    <template #action>
                        <button v-if="can('students.manage')" type="button" class="btn btn-primary" @click="openCreate">{{ $t('students.addStudent') }}</button>
                    </template>
                </g-empty-state>
            </template>
        </g-data-table>

        <student-form-drawer v-model="showDrawer" :edit-id="editId" @saved="reload" />
    </div>
</template>

<script setup lang="ts">
    import type { StudentListItem } from '@gymcrm/api-client';

    definePageMeta({ permission: 'students.view' });

    const api = useApi();
    const { can } = useCan();
    const { t } = useI18n();
    const router = useRouter();

    const rows = ref<StudentListItem[]>([]);
    const loading = ref(true);
    const error = ref('');
    const total = ref(0);
    const page = ref(1);
    const search = ref('');
    const statusFilter = ref('');
    const branches = ref<Record<string, string>>({});

    const showDrawer = ref(false);
    const editId = ref<string | undefined>();

    const columns = computed(() => [
        { key: 'name', label: t('students.colStudent') },
        { key: 'status', label: t('common.status') },
        { key: 'primaryBranchId', label: t('students.colBranch') },
        { key: 'remainingSessions', label: t('students.colRemaining') },
        { key: 'hubStatus', label: t('students.colHub') },
    ]);

    const statusLabel = (s: string) => t(`students.status${s.charAt(0).toUpperCase()}${s.slice(1)}`);
    const statusTone = (s: string) => (({ active: 'success', trial: 'info', paused: 'warning', churned: 'muted' }) as const)[s] ?? 'muted';
    const branchName = (id: string) => branches.value[id] ?? '';

    async function reload() {
        loading.value = true;
        error.value = '';
        try {
            // 分店名對照若尚未載入（如首次載入失敗）一併補上，讓 Retry 完整恢復
            if (Object.keys(branches.value).length === 0) {
                const bs = await api.branches.list();
                branches.value = Object.fromEntries(bs.data.map((b) => [b.id, b.name]));
            }
            const res = await api.students.list({ page: page.value, search: search.value, filters: statusFilter.value ? { status: statusFilter.value } : undefined });
            rows.value = res.data;
            total.value = res.meta.total;
        } catch (e) {
            error.value = t('errors.INTERNAL_ERROR');
        } finally {
            loading.value = false;
        }
    }

    let debTimer: ReturnType<typeof setTimeout>;
    const debouncedReload = () => {
        clearTimeout(debTimer);
        debTimer = setTimeout(() => {
            page.value = 1;
            reload();
        }, 300);
    };

    const openCreate = () => {
        editId.value = undefined;
        showDrawer.value = true;
    };
    const go = (id: string) => router.push(`/students/${id}`);

    onMounted(reload); // reload 內含分店對照載入
</script>
