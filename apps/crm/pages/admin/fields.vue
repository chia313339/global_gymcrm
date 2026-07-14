<template>
    <div>
        <g-page-header :title="$t('admin.fields')" :breadcrumb="[{ label: $t('admin.title'), to: '/admin' }, { label: $t('admin.fields') }]">
            <template #actions>
                <button type="button" class="btn btn-primary btn-sm" @click="openCreate"><icon-plus class="h-4 w-4 ltr:mr-1" />{{ $t('admin.addField') }}</button>
            </template>
        </g-page-header>

        <div class="mb-4 flex gap-1 border-b border-[#e0e6ed] dark:border-[#191e3a]">
            <button v-for="e in entities" :key="e.key" type="button" class="border-b-2 px-4 py-2 text-sm font-semibold" :class="entity === e.key ? 'border-primary text-primary' : 'border-transparent text-white-dark'" @click="switchEntity(e.key)">{{ e.label }}</button>
        </div>

        <div class="grid gap-4 lg:grid-cols-2">
            <div class="panel">
                <div v-for="f in fields" :key="f.id" class="flex items-center justify-between border-b border-[#e0e6ed] py-2 last:border-0 dark:border-[#191e3a]">
                    <div class="flex items-center gap-2">
                        <span v-if="f.system" title="system">🔒</span>
                        <div>
                            <div class="text-sm font-semibold">{{ f.label }} <span v-if="f.required" class="text-danger">*</span></div>
                            <div class="text-xs text-white-dark">{{ f.key }} · {{ f.type }}</div>
                        </div>
                    </div>
                    <div class="flex items-center gap-2">
                        <span v-if="!f.active" class="text-xs text-white-dark">{{ $t('common.inactive') }}</span>
                        <button v-if="!f.system" type="button" class="text-xs text-primary" @click="openEdit(f)">{{ $t('common.edit') }}</button>
                        <button v-if="!f.system" type="button" class="text-xs text-danger" @click="del(f.id)">{{ $t('common.delete') }}</button>
                    </div>
                </div>
            </div>

            <!-- live 預覽 -->
            <div class="panel">
                <h3 class="mb-3 text-sm font-semibold text-white-dark">{{ $t('profile.previewHub') }} · {{ entityLabel }}</h3>
                <g-form-builder :fields="previewFields" :model-value="previewModel" />
            </div>
        </div>

        <g-drawer v-model="showDrawer" :title="editId ? $t('common.edit') : $t('admin.addField')">
            <div class="space-y-3">
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.name') }} *</label><input v-model="draft.label" type="text" class="form-input" /></div>
                <div>
                    <label class="mb-1 block text-sm font-semibold">{{ $t('admin.fieldType') }}</label>
                    <select v-model="draft.type" class="form-select" :disabled="!!editId">
                        <option v-for="ty in fieldTypes" :key="ty" :value="ty">{{ ty }}</option>
                    </select>
                </div>
                <div v-if="draft.type === 'select' || draft.type === 'multiselect'">
                    <label class="mb-1 block text-sm font-semibold">{{ $t('admin.options') }}</label>
                    <select v-model="draft.optionSetId" class="form-select"><option v-for="o in optionSets" :key="o.id" :value="o.id">{{ o.name }}</option></select>
                </div>
                <label class="flex items-center gap-2 text-sm"><input v-model="draft.required" type="checkbox" class="form-checkbox" />{{ $t('common.required') }}</label>
            </div>
            <template #footer>
                <div class="flex justify-end gap-2">
                    <button type="button" class="btn btn-outline-primary" @click="showDrawer = false">{{ $t('common.cancel') }}</button>
                    <button type="button" class="btn btn-primary" :disabled="!draft.label" @click="save">{{ $t('common.save') }}</button>
                </div>
            </template>
        </g-drawer>
    </div>
</template>

<script setup lang="ts">
    import type { CustomFieldDef, CustomFieldEntity, OptionSet } from '@gymcrm/schemas';
    import type { FormField } from '~/components/g/FormBuilder.vue';

    definePageMeta({ permission: 'admin.access' });
    const api = useApi();
    const { t } = useI18n();

    const entities = computed(() => [
        { key: 'student' as const, label: t('nav.students') },
        { key: 'staff' as const, label: t('nav.staff') },
        { key: 'contract' as const, label: t('nav.contracts') },
        { key: 'booking' as const, label: t('nav.booking') },
    ]);
    const entity = ref<CustomFieldEntity>('student');
    const entityLabel = computed(() => entities.value.find((e) => e.key === entity.value)?.label);
    const fields = ref<CustomFieldDef[]>([]);
    const optionSets = ref<OptionSet[]>([]);
    const fieldTypes = ['text', 'textarea', 'number', 'date', 'select', 'multiselect', 'boolean'];

    const showDrawer = ref(false);
    const editId = ref<string | undefined>();
    const draft = ref<{ label: string; type: CustomFieldDef['type']; optionSetId?: string; required: boolean }>({ label: '', type: 'text', required: false });
    const previewModel = ref({});

    const previewFields = computed<FormField[]>(() =>
        fields.value
            .filter((f) => f.active)
            .map((f) => {
                const set = f.optionSetId ? optionSets.value.find((s) => s.id === f.optionSetId) : undefined;
                return { key: f.key, label: f.label, type: (f.type === 'file' ? 'text' : f.type) as FormField['type'], required: f.required, options: set?.values.map((v) => ({ value: v.value, label: v.label })) };
            }),
    );

    async function load() {
        fields.value = await api.admin.fields.list(entity.value);
        optionSets.value = await api.admin.optionSets.list();
    }
    const switchEntity = (e: CustomFieldEntity) => {
        entity.value = e;
        load();
    };
    const openCreate = () => {
        editId.value = undefined;
        draft.value = { label: '', type: 'text', required: false, optionSetId: optionSets.value[0]?.id };
        showDrawer.value = true;
    };
    const openEdit = (f: CustomFieldDef) => {
        editId.value = f.id;
        draft.value = { label: f.label, type: f.type, required: f.required, optionSetId: f.optionSetId };
        showDrawer.value = true;
    };
    async function save() {
        await api.admin.fields.save({ id: editId.value, entity: entity.value, label: draft.value.label, type: draft.value.type, required: draft.value.required, optionSetId: draft.value.optionSetId });
        showDrawer.value = false;
        await load();
    }
    async function del(id: string) {
        if (!window.confirm(t('common.deleteConfirm'))) return;
        await api.admin.fields.delete(id);
        await load();
    }
    onMounted(load);
</script>
