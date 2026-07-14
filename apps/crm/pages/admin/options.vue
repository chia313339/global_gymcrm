<template>
    <div>
        <g-page-header :title="$t('admin.options')" :breadcrumb="[{ label: $t('admin.title'), to: '/admin' }, { label: $t('admin.options') }]" />
        <div class="grid gap-4 lg:grid-cols-3">
            <div class="panel lg:col-span-1">
                <button v-for="o in sets" :key="o.id" type="button" class="flex w-full items-center justify-between border-b border-[#e0e6ed] py-2 text-left last:border-0 dark:border-[#191e3a]" :class="selected?.id === o.id ? 'text-primary' : ''" @click="select(o)">
                    <span class="text-sm font-semibold">{{ o.name }} <span v-if="o.system">🔒</span></span>
                    <span class="text-xs text-white-dark">{{ o.values.length }}</span>
                </button>
            </div>
            <div v-if="selected" class="panel lg:col-span-2">
                <h3 class="mb-3 font-semibold">{{ selected.name }}</h3>
                <div v-for="(v, i) in selected.values" :key="i" class="mb-1 flex items-center gap-2">
                    <input v-model="v.label" type="text" class="form-input flex-1 text-sm" />
                    <label class="flex items-center gap-1 text-xs"><input v-model="v.active" type="checkbox" class="form-checkbox" />{{ $t('common.active') }}</label>
                </div>
                <div class="mt-3 flex gap-2">
                    <button type="button" class="btn btn-outline-primary btn-sm" @click="addValue">＋</button>
                    <button type="button" class="btn btn-primary btn-sm ltr:ml-auto" @click="save">{{ $t('common.save') }}</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import type { OptionSet } from '@gymcrm/schemas';
    definePageMeta({ permission: 'admin.access' });
    const api = useApi();
    const sets = ref<OptionSet[]>([]);
    const selected = ref<OptionSet | null>(null);
    const select = (o: OptionSet) => (selected.value = JSON.parse(JSON.stringify(o)));
    const addValue = () => selected.value?.values.push({ value: `v-${Date.now()}`, label: '', order: selected.value.values.length, active: true });
    async function save() {
        if (!selected.value) return;
        await api.admin.optionSets.save({ id: selected.value.id, name: selected.value.name, values: selected.value.values });
        await load();
    }
    async function load() {
        sets.value = await api.admin.optionSets.list();
    }
    onMounted(load);
</script>
