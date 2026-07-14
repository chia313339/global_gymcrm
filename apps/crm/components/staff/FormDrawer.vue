<template>
    <g-drawer v-model="open" :title="$t('staff.addStaff')">
        <div class="space-y-3">
            <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.name') }} *</label><input v-model="form.name" type="text" class="form-input" /></div>
            <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.email') }} *</label><input v-model="form.email" type="email" class="form-input" /></div>
            <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.phone') }}</label><input v-model="form.phone" type="text" class="form-input" /></div>

            <div>
                <label class="mb-1 block text-sm font-semibold">{{ $t('staff.roles') }} *</label>
                <div v-for="(a, i) in assignments" :key="i" class="mb-2 flex items-center gap-2">
                    <select v-model="a.roleKey" class="form-select flex-1 text-sm"><option v-for="r in roles" :key="r.key" :value="r.key">{{ r.name }}</option></select>
                    <select v-model="a.scope" class="form-select w-28 text-sm"><option value="org">{{ $t('staff.scopeOrg') }}</option><option value="branch">{{ $t('staff.scopeBranch') }}</option></select>
                    <select v-if="a.scope === 'branch'" v-model="a.branchId" class="form-select w-32 text-sm"><option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option></select>
                    <button type="button" class="text-danger" @click="assignments.splice(i, 1)">✕</button>
                </div>
                <button type="button" class="btn btn-sm btn-outline-primary" @click="addRole">＋ {{ $t('staff.addRole') }}</button>
            </div>
            <p v-if="error" class="text-sm text-danger">{{ error }}</p>
        </div>
        <template #footer>
            <div class="flex justify-end gap-2">
                <button type="button" class="btn btn-outline-primary" @click="open = false">{{ $t('common.cancel') }}</button>
                <button type="button" class="btn btn-primary" :disabled="saving" @click="submit">{{ $t('common.save') }}</button>
            </div>
        </template>
    </g-drawer>
</template>

<script setup lang="ts">
    import { ApiError } from '@gymcrm/schemas';
    import type { AssignmentInput } from '@gymcrm/api-client';

    const props = defineProps<{ modelValue: boolean }>();
    const emit = defineEmits<{ 'update:modelValue': [boolean]; saved: [] }>();
    const open = computed({ get: () => props.modelValue, set: (v) => emit('update:modelValue', v) });

    const api = useApi();
    const { t } = useI18n();
    const roles = ref<{ key: string; name: string }[]>([]);
    const branches = ref<{ id: string; name: string }[]>([]);
    const form = ref({ name: '', email: '', phone: '' });
    const assignments = ref<AssignmentInput[]>([]);
    const saving = ref(false);
    const error = ref('');

    watch(open, async (v) => {
        if (!v) return;
        error.value = '';
        form.value = { name: '', email: '', phone: '' };
        roles.value = (await api.roles.list()).filter((r) => r.key !== 'owner').map((r) => ({ key: r.key, name: r.name }));
        branches.value = (await api.branches.list()).data.map((b) => ({ id: b.id, name: b.name }));
        assignments.value = [{ roleKey: 'coach', scope: 'branch', branchId: branches.value[0]?.id }];
    });
    const addRole = () => assignments.value.push({ roleKey: 'coach', scope: 'branch', branchId: branches.value[0]?.id });

    async function submit() {
        saving.value = true;
        error.value = '';
        try {
            await api.staff.create({ ...form.value, assignments: assignments.value });
            open.value = false;
            emit('saved');
        } catch (e) {
            error.value = e instanceof ApiError ? t(`errors.${e.code}`) : t('errors.INTERNAL_ERROR');
        } finally {
            saving.value = false;
        }
    }
</script>
