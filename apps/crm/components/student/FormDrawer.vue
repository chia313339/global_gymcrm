<template>
    <g-drawer v-model="open" :title="editId ? $t('students.editStudent') : $t('students.addStudent')">
        <g-form-builder v-model="form" :fields="allFields" :errors="errors" @submit="submit" />
        <template #footer>
            <div class="flex justify-end gap-2">
                <button type="button" class="btn btn-outline-danger" @click="open = false">{{ $t('common.cancel') }}</button>
                <button type="button" class="btn btn-primary" :disabled="saving" @click="submit">{{ saving ? $t('common.loading') : $t('common.save') }}</button>
            </div>
        </template>
    </g-drawer>
</template>

<script setup lang="ts">
    import { ApiError, type Student } from '@gymcrm/schemas';
    import type { FormField } from '~/components/g/FormBuilder.vue';

    const props = defineProps<{ modelValue: boolean; editId?: string }>();
    const emit = defineEmits<{ 'update:modelValue': [boolean]; saved: [] }>();
    const open = computed({ get: () => props.modelValue, set: (v) => emit('update:modelValue', v) });

    const api = useApi();
    const { t } = useI18n();
    const { fields: customFields, load: loadCustom } = useCustomFields('student');

    const branches = ref<{ value: string; label: string }[]>([]);
    const form = ref<Record<string, unknown>>({});
    const errors = ref<Record<string, string>>({});
    const saving = ref(false);

    const baseFields = computed<FormField[]>(() => [
        { key: 'name', label: t('common.name'), type: 'text', required: true },
        { key: 'email', label: t('common.email'), type: 'text', required: true },
        { key: 'phone', label: t('common.phone'), type: 'text' },
        { key: 'primaryBranchId', label: t('students.colBranch'), type: 'select', required: true, options: branches.value },
        {
            key: 'status',
            label: t('common.status'),
            type: 'select',
            required: true,
            options: [
                { value: 'trial', label: t('students.statusTrial') },
                { value: 'active', label: t('students.statusActive') },
                { value: 'paused', label: t('students.statusPaused') },
                { value: 'churned', label: t('students.statusChurned') },
            ],
        },
        { key: 'gender', label: t('common.gender'), type: 'select', options: [
            { value: 'male', label: t('common.male') },
            { value: 'female', label: t('common.female') },
            { value: 'other', label: t('common.other') },
        ] },
        { key: 'birthday', label: t('common.birthday'), type: 'date' },
    ]);
    const allFields = computed(() => [...baseFields.value, ...customFields.value]);

    watch(open, async (v) => {
        if (!v) return;
        errors.value = {};
        await loadCustom();
        branches.value = (await api.branches.list()).data.map((b) => ({ value: b.id, label: b.name }));
        if (props.editId) {
            const s = await api.students.get(props.editId);
            form.value = { name: s.name, email: s.email, phone: s.phone, primaryBranchId: s.primaryBranchId, status: s.status, gender: s.gender, birthday: s.birthday, ...s.custom };
        } else {
            form.value = { status: 'trial', primaryBranchId: branches.value[0]?.value };
        }
    });

    function splitCustom(): { base: Partial<Student>; custom: Record<string, unknown> } {
        const customKeys = new Set(customFields.value.map((f) => f.key));
        const base: Record<string, unknown> = {};
        const custom: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(form.value)) {
            if (customKeys.has(k)) custom[k] = v;
            else base[k] = v;
        }
        return { base: base as Partial<Student>, custom };
    }

    async function submit() {
        saving.value = true;
        errors.value = {};
        try {
            const { base, custom } = splitCustom();
            const payload = { ...base, custom } as Partial<Student> & { name: string; email: string; primaryBranchId: string };
            if (props.editId) await api.students.update(props.editId, payload);
            else await api.students.create(payload);
            open.value = false;
            emit('saved');
        } catch (e) {
            if (e instanceof ApiError) {
                if (e.details) for (const [k, codes] of Object.entries(e.details)) errors.value[k] = t(`errors.${e.code}`) || codes[0];
                if (!Object.keys(errors.value).length) errors.value.email = t(`errors.${e.code}`);
            }
        } finally {
            saving.value = false;
        }
    }
</script>
