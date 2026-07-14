<template>
    <div class="panel h-full">
        <div class="flex items-center justify-between">
            <div class="text-sm font-semibold text-white-dark">{{ label }}</div>
            <span v-if="badge" class="rounded-full px-2 py-0.5 text-xs" :class="badgeClass">{{ badge }}</span>
        </div>
        <div class="mt-2 flex items-end gap-2">
            <div class="text-2xl font-bold" :class="valueClass">{{ value }}</div>
            <div v-if="unit" class="pb-1 text-xs text-white-dark">{{ unit }}</div>
        </div>
        <div v-if="hint" class="mt-1 text-xs text-white-dark">{{ hint }}</div>
    </div>
</template>

<script setup lang="ts">
    const props = defineProps<{
        label: string;
        value: string | number;
        unit?: string;
        hint?: string;
        badge?: string;
        tone?: 'default' | 'danger' | 'success' | 'warning';
    }>();
    const valueClass = computed(() => ({ danger: 'text-danger', success: 'text-success', warning: 'text-warning', default: 'text-black dark:text-white' })[props.tone ?? 'default']);
    const badgeClass = computed(() => (props.tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-primary/10 text-primary'));
</script>
