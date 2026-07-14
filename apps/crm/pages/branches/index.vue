<template>
    <div>
        <g-page-header :title="$t('branches.title')">
            <template #actions>
                <button v-if="can('branches.manage')" type="button" class="btn btn-primary" @click="openCreate"><icon-plus class="h-4 w-4 ltr:mr-1" />{{ $t('branches.addBranch') }}</button>
            </template>
        </g-page-header>

        <div v-if="loading" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div v-for="i in 3" :key="i" class="h-40 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
        </div>
        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div v-for="b in branches" :key="b.id" class="panel" :class="b.active ? '' : 'opacity-60'">
                <div class="mb-2 flex items-center justify-between">
                    <h3 class="text-lg font-bold">{{ b.name }}</h3>
                    <span class="rounded bg-primary/10 px-2 py-0.5 text-xs text-primary">{{ b.code }}</span>
                </div>
                <p class="text-sm text-white-dark">{{ b.address }}</p>
                <p class="text-sm text-white-dark">{{ b.phone }}</p>
                <div class="mt-3 flex items-center gap-2 border-t border-[#e0e6ed] pt-3 text-xs dark:border-[#191e3a]">
                    <span class="text-white-dark">{{ $t('branches.manager') }}:</span>
                    <span class="font-semibold">{{ managerNames(b.managerStaffIds) }}</span>
                </div>
            </div>
        </div>

        <g-drawer v-model="showCreate" :title="$t('branches.addBranch')">
            <div class="space-y-3">
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.name') }} *</label><input v-model="form.name" type="text" class="form-input" /></div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('branches.code') }}</label><input v-model="form.code" type="text" class="form-input" /></div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('branches.address') }}</label><input v-model="form.address" type="text" class="form-input" /></div>
                <p v-if="error" class="text-sm text-danger">{{ error }}</p>
            </div>
            <template #footer><div class="flex justify-end gap-2"><button type="button" class="btn btn-outline-primary" @click="showCreate = false">{{ $t('common.cancel') }}</button><button type="button" class="btn btn-primary" @click="submit">{{ $t('common.save') }}</button></div></template>
        </g-drawer>
    </div>
</template>

<script setup lang="ts">
    import { ApiError, type Branch } from '@gymcrm/schemas';

    definePageMeta({ permission: 'branches.view' });
    const api = useApi();
    const { can } = useCan();
    const { t } = useI18n();

    const branches = ref<Branch[]>([]);
    const loading = ref(true);
    const staffNames = ref<Record<string, string>>({});
    const showCreate = ref(false);
    const form = ref({ name: '', code: '', address: '' });
    const error = ref('');

    const managerNames = (ids: string[]) => ids.map((id) => staffNames.value[id] ?? id).join(', ');
    const openCreate = () => { form.value = { name: '', code: '', address: '' }; error.value = ''; showCreate.value = true; };
    async function submit() {
        error.value = '';
        try {
            await api.branches.create(form.value);
            showCreate.value = false;
            await load();
        } catch (e) {
            error.value = e instanceof ApiError ? t(`errors.${e.code}`) : t('errors.INTERNAL_ERROR');
        }
    }
    async function load() {
        loading.value = true;
        branches.value = (await api.branches.list()).data;
        loading.value = false;
    }
    onMounted(async () => {
        staffNames.value = Object.fromEntries((await api.staff.list({ pageSize: 100 })).data.map((s) => [s.id, s.name]));
        await load();
    });
</script>
