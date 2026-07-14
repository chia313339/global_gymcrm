<template>
    <div class="flex min-h-[70vh] flex-col items-center justify-center text-center">
        <div class="text-7xl">🔒</div>
        <h1 class="mt-4 text-2xl font-bold text-black dark:text-white">403</h1>
        <p class="mt-1 text-white-dark">{{ $t('errors.FORBIDDEN') }}</p>
        <NuxtLink to="/" class="btn btn-primary mt-5">{{ $t('nav.dashboard') }}</NuxtLink>
    </div>
</template>

<script setup lang="ts">
    definePageMeta({ public: true });
</script>
