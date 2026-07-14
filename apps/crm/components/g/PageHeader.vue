<template>
    <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
            <ul v-if="breadcrumb?.length" class="mb-1 flex items-center gap-1 text-xs text-white-dark">
                <li v-for="(b, i) in breadcrumb" :key="i" class="flex items-center gap-1">
                    <NuxtLink v-if="b.to" :to="b.to" class="hover:text-primary">{{ b.label }}</NuxtLink>
                    <span v-else>{{ b.label }}</span>
                    <span v-if="i < breadcrumb.length - 1">/</span>
                </li>
            </ul>
            <h1 class="text-xl font-bold text-black dark:text-white sm:text-2xl">{{ title }}</h1>
            <p v-if="subtitle" class="mt-0.5 text-sm text-white-dark">{{ subtitle }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
            <slot name="actions" />
        </div>
    </div>
</template>

<script setup lang="ts">
    defineProps<{
        title: string;
        subtitle?: string;
        breadcrumb?: { label: string; to?: string }[];
    }>();
</script>
