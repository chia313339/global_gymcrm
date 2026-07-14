<template>
    <div>
        <g-page-header :title="$t('admin.title')" />
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <NuxtLink v-for="item in items" :key="item.to" :to="item.to" class="panel flex flex-col items-center gap-2 py-6 text-center transition hover:shadow-lg">
                <span class="text-3xl">{{ item.emoji }}</span>
                <span class="font-semibold">{{ item.label }}</span>
            </NuxtLink>
        </div>
    </div>
</template>

<script setup lang="ts">
    definePageMeta({ permission: 'admin.access' });
    const { t } = useI18n();
    const items = computed(() => [
        { to: '/admin/roles', emoji: '🔐', label: t('admin.roles') },
        { to: '/admin/fields', emoji: '🧩', label: t('admin.fields') },
        { to: '/admin/options', emoji: '📑', label: t('admin.options') },
        { to: '/admin/course-types', emoji: '🏋️', label: t('admin.courseTypes') },
        { to: '/admin/import', emoji: '📥', label: t('admin.import') },
        { to: '/admin/subscription', emoji: '💳', label: t('admin.subscription') },
        { to: '/admin/settings', emoji: '⚙️', label: t('admin.settings') },
    ]);
</script>
