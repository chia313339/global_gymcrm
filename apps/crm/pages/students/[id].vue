<template>
    <div>
        <g-page-header :title="student?.name ?? '…'" :breadcrumb="[{ label: $t('students.title'), to: '/students' }, { label: student?.name ?? '' }]" />
        <div v-if="student" class="panel">
            <p class="text-white-dark">{{ student.email }}</p>
            <p class="mt-2 text-3xl font-bold text-primary">{{ $t('common.remainingSessions', { count: student.remainingSessions }) }}</p>
        </div>
    </div>
</template>

<script setup lang="ts">
    import type { StudentListItem } from '@gymcrm/api-client';

    definePageMeta({ permission: 'students.view' });
    const api = useApi();
    const route = useRoute();
    const student = ref<StudentListItem | null>(null);
    onMounted(async () => {
        student.value = await api.students.get(route.params.id as string);
    });
</script>
