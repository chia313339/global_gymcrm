<template>
    <div v-if="sub">
        <g-page-header :title="$t('admin.subscription')" :breadcrumb="[{ label: $t('admin.title'), to: '/admin' }, { label: $t('admin.subscription') }]" />
        <div class="panel max-w-lg">
            <div class="mb-4 flex items-center justify-between">
                <div>
                    <div class="text-2xl font-bold uppercase text-primary">{{ sub.plan }}</div>
                    <div class="text-sm text-white-dark">{{ $t('common.status') }}: {{ sub.status }} · {{ sub.validUntil }}</div>
                </div>
                <span class="rounded-full bg-success/10 px-3 py-1 text-sm text-success">{{ $t('students.statusActive') }}</span>
            </div>
            <div class="space-y-3">
                <div v-for="u in usageRows" :key="u.label">
                    <div class="mb-1 flex justify-between text-sm"><span>{{ u.label }}</span><span>{{ u.used }} / {{ u.limit }}</span></div>
                    <div class="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"><div class="h-full bg-primary" :style="{ width: Math.min(100, (u.used / u.limit) * 100) + '%' }" /></div>
                </div>
            </div>
            <button type="button" class="btn btn-primary mt-5 w-full" @click="upgrade">{{ $t('admin.upgrade') }}</button>
        </div>
    </div>
</template>

<script setup lang="ts">
    definePageMeta({ permission: 'admin.access' });
    const api = useApi();
    const { t } = useI18n();
    const sub = ref<Awaited<ReturnType<typeof api.orgs.subscription>> | null>(null);
    const usageRows = computed(() => sub.value ? [
        { label: t('nav.branches'), used: sub.value.usage.branches, limit: sub.value.limits.branches },
        { label: t('nav.staff'), used: sub.value.usage.staff, limit: sub.value.limits.staff },
        { label: t('nav.students'), used: sub.value.usage.students, limit: sub.value.limits.students },
    ] : []);
    const upgrade = () => window.open('https://example.com/pricing', '_blank');
    onMounted(async () => { sub.value = await api.orgs.subscription(); });
</script>
