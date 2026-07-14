<template>
    <div class="flex flex-col items-center justify-center px-4 py-12 text-center">
        <div class="mb-3 grid h-16 w-16 place-content-center rounded-full bg-primary/10 text-3xl">{{ emoji ?? '📋' }}</div>
        <h3 class="text-base font-semibold text-black dark:text-white">{{ title }}</h3>
        <p v-if="description" class="mt-1 max-w-sm text-sm text-white-dark">{{ description }}</p>
        <div v-if="$slots.action" class="mt-4">
            <slot name="action" />
        </div>
    </div>
</template>

<script setup lang="ts">
    defineProps<{ title: string; description?: string; emoji?: string }>();
</script>
