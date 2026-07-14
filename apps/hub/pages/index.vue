<template>
    <div class="space-y-4">
        <div class="rounded-2xl bg-primary p-6 text-white">
            <h1 class="text-xl font-bold">GymCRM Hub</h1>
            <p class="mt-1 text-sm opacity-80">Mobile shell ready — features arrive with M5 (tasks/BOARD.md)</p>
        </div>
        <div class="rounded-2xl border border-[#e0e6ed] p-6 dark:border-[#191e3a]">
            <p class="text-xs text-[#888ea8]">schemas v{{ SCHEMA_VERSION }} - {{ SUPPORTED_LOCALES.length }} locales ready</p>
        </div>
    </div>
</template>
<script setup lang="ts">
    import { SCHEMA_VERSION, SUPPORTED_LOCALES } from '@gymcrm/schemas';

    definePageMeta({ layout: 'mobile' });
</script>
