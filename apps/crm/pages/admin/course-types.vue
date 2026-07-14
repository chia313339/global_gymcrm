<template>
    <div>
        <g-page-header :title="$t('admin.courseTypes')" :breadcrumb="[{ label: $t('admin.title'), to: '/admin' }, { label: $t('admin.courseTypes') }]">
            <template #actions><button type="button" class="btn btn-primary btn-sm" @click="openCreate"><icon-plus class="h-4 w-4 ltr:mr-1" />{{ $t('common.add') }}</button></template>
        </g-page-header>
        <div class="panel">
            <div v-for="ct in list" :key="ct.id" class="flex items-center justify-between border-b border-[#e0e6ed] py-3 last:border-0 dark:border-[#191e3a]">
                <div class="flex items-center gap-3">
                    <span class="h-4 w-4 rounded-full" :style="{ background: ct.color }" />
                    <div><div class="font-semibold">{{ ct.name }}</div><div class="text-xs text-white-dark">{{ ct.durationMin }}min · {{ $t('admin.sessionCost') }} {{ ct.sessionCost }}</div></div>
                </div>
                <button type="button" class="text-xs text-primary" @click="openEdit(ct)">{{ $t('common.edit') }}</button>
            </div>
        </div>
        <g-drawer v-model="show" :title="$t('admin.courseTypes')">
            <div class="space-y-3">
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.name') }} *</label><input v-model="draft.name" type="text" class="form-input" /></div>
                <div class="grid grid-cols-2 gap-2">
                    <div><label class="mb-1 block text-sm font-semibold">{{ $t('training.duration') }}</label><input v-model.number="draft.durationMin" type="number" class="form-input" /></div>
                    <div><label class="mb-1 block text-sm font-semibold">{{ $t('admin.sessionCost') }}</label><input v-model.number="draft.sessionCost" type="number" min="0" class="form-input" /></div>
                </div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.status') }}</label><input v-model="draft.color" type="color" class="h-10 w-full" /></div>
            </div>
            <template #footer><div class="flex justify-end gap-2"><button type="button" class="btn btn-outline-primary" @click="show = false">{{ $t('common.cancel') }}</button><button type="button" class="btn btn-primary" @click="save">{{ $t('common.save') }}</button></div></template>
        </g-drawer>
    </div>
</template>

<script setup lang="ts">
    import type { CourseType } from '@gymcrm/schemas';
    definePageMeta({ permission: 'admin.access' });
    const api = useApi();
    const list = ref<CourseType[]>([]);
    const show = ref(false);
    const draft = ref<Partial<CourseType> & { name: string }>({ name: '', durationMin: 60, sessionCost: 1, color: '#4361ee' });
    const openCreate = () => { draft.value = { name: '', durationMin: 60, sessionCost: 1, color: '#4361ee' }; show.value = true; };
    const openEdit = (ct: CourseType) => { draft.value = { ...ct }; show.value = true; };
    async function save() { await api.contracts.saveCourseType(draft.value); show.value = false; await load(); }
    async function load() { list.value = await api.contracts.courseTypes(); }
    onMounted(load);
</script>
