<template>
    <div v-if="org">
        <g-page-header :title="$t('admin.settings')" :breadcrumb="[{ label: $t('admin.title'), to: '/admin' }, { label: $t('admin.settings') }]" />
        <div class="panel max-w-lg space-y-3">
            <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.name') }}</label><input v-model="org.name" type="text" class="form-input" /></div>
            <div class="grid grid-cols-2 gap-2">
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.month') }}</label><input v-model="org.timezone" type="text" class="form-input" /></div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('finance.amount') }}</label><input v-model="org.currency" type="text" class="form-input" /></div>
            </div>
            <button type="button" class="btn btn-primary" @click="save">{{ $t('common.save') }}</button>
            <div v-if="saved" class="text-sm text-success">{{ $t('common.saved') }}</div>

            <div v-if="demoMode" class="mt-6 border-t border-[#e0e6ed] pt-4 dark:border-[#191e3a]">
                <button type="button" class="btn btn-outline-danger" @click="reset">{{ $t('admin.resetDemo') }}</button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import type { Org } from '@gymcrm/schemas';
    definePageMeta({ permission: 'admin.access' });
    const api = useApi();
    const org = ref<Org | null>(null);
    const saved = ref(false);
    const demoMode = useRuntimeConfig().public.demoMode === '1';
    async function save() {
        if (!org.value) return;
        await api.orgs.update({ name: org.value.name, timezone: org.value.timezone, currency: org.value.currency });
        saved.value = true;
        setTimeout(() => (saved.value = false), 2000);
    }
    async function reset() {
        await api.demo.reset();
        window.location.href = '/';
    }
    onMounted(async () => { org.value = await api.orgs.getCurrent(); });
</script>
