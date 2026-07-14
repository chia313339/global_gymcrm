<template>
    <div class="flex min-h-[60vh] items-center justify-center">
        <div class="panel max-w-lg text-center">
            <h1 class="mb-2 text-2xl font-bold text-primary">GymCRM Console</h1>
            <p class="text-white-dark">M0 bootstrap OK — CRM modules arrive with M1-M4 (tasks/BOARD.md)</p>
            <p class="mt-4 text-xs text-white-dark">schemas v{{ SCHEMA_VERSION }} - {{ SUPPORTED_LOCALES.length }} locales ready</p>
        </div>
    </div>
</template>
<script setup lang="ts">
    import { SCHEMA_VERSION, SUPPORTED_LOCALES } from '@gymcrm/schemas';
</script>
