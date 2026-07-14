<template>
    <div v-if="staff">
        <g-page-header :title="staff.name" :subtitle="staff.email" :breadcrumb="[{ label: $t('staff.title'), to: '/staff' }, { label: staff.name }]">
            <template #actions>
                <g-status-badge :label="statusLabel(staff.status)" :tone="statusTone(staff.status)" />
            </template>
        </g-page-header>

        <div class="grid gap-4 lg:grid-cols-2">
            <div class="panel">
                <h3 class="mb-3 font-semibold">{{ $t('staff.roles') }}</h3>
                <div v-for="(a, i) in assignments" :key="i" class="mb-2 flex items-center gap-2">
                    <select v-model="a.roleKey" class="form-select flex-1 text-sm" :disabled="!can('staff.manage')"><option v-for="r in roles" :key="r.key" :value="r.key">{{ r.name }}</option></select>
                    <select v-model="a.scope" class="form-select w-24 text-sm" :disabled="!can('staff.manage')"><option value="org">{{ $t('staff.scopeOrg') }}</option><option value="branch">{{ $t('staff.scopeBranch') }}</option></select>
                    <select v-if="a.scope === 'branch'" v-model="a.branchId" class="form-select w-28 text-sm" :disabled="!can('staff.manage')"><option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option></select>
                    <button v-if="can('staff.manage')" type="button" class="text-danger" @click="assignments.splice(i, 1)">✕</button>
                </div>
                <div v-if="can('staff.manage')" class="mt-2 flex gap-2">
                    <button type="button" class="btn btn-sm btn-outline-primary" @click="addRole">＋ {{ $t('staff.addRole') }}</button>
                    <button type="button" class="btn btn-sm btn-primary ltr:ml-auto" @click="saveAssignments">{{ $t('common.save') }}</button>
                </div>
                <p v-if="error" class="mt-2 text-sm text-danger">{{ error }}</p>
            </div>

            <div class="panel">
                <h3 class="mb-3 font-semibold">{{ $t('staff.effectivePerms') }}</h3>
                <div class="flex flex-wrap gap-1">
                    <span v-for="p in effective" :key="p" class="rounded bg-gray-100 px-2 py-0.5 text-xs dark:bg-gray-800">{{ p }}</span>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { ApiError, type Staff } from '@gymcrm/schemas';
    import type { AssignmentInput } from '@gymcrm/api-client';

    definePageMeta({ permission: 'staff.view' });
    const api = useApi();
    const route = useRoute();
    const { can } = useCan();
    const { t } = useI18n();

    const staff = ref<Staff | null>(null);
    const assignments = ref<AssignmentInput[]>([]);
    const roles = ref<{ key: string; name: string }[]>([]);
    const branches = ref<{ id: string; name: string }[]>([]);
    const effective = ref<string[]>([]);
    const error = ref('');

    const statusLabel = (s: string) => (s === 'active' ? t('students.statusActive') : t(`staff.status${s.charAt(0).toUpperCase()}${s.slice(1)}`));
    const statusTone = (s: string) => (({ active: 'success', invited: 'info', suspended: 'warning', left: 'muted' }) as const)[s] ?? 'muted';
    const addRole = () => assignments.value.push({ roleKey: 'coach', scope: 'branch', branchId: branches.value[0]?.id });

    async function saveAssignments() {
        error.value = '';
        try {
            await api.staff.setAssignments(route.params.id as string, assignments.value);
            await loadPerms();
        } catch (e) {
            error.value = e instanceof ApiError ? t(`errors.${e.code}`) : t('errors.INTERNAL_ERROR');
        }
    }
    async function loadPerms() {
        effective.value = (await api.staff.effectivePermissions(route.params.id as string)).permissions;
    }
    onMounted(async () => {
        const id = route.params.id as string;
        const s = await api.staff.get(id);
        staff.value = s;
        assignments.value = s.assignments.map((a) => ({ roleKey: a.roleKey, scope: a.scope, branchId: a.branchId }));
        roles.value = (await api.roles.list()).filter((r) => r.key !== 'owner').map((r) => ({ key: r.key, name: r.name }));
        branches.value = (await api.branches.list()).data.map((b) => ({ id: b.id, name: b.name }));
        await loadPerms();
    });
</script>
