<template>
    <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="cls">
        <span class="mr-1 h-1.5 w-1.5 rounded-full" :class="dotCls" />
        {{ label }}
    </span>
</template>

<script setup lang="ts">
    // 語意色固定（docs/04 §1）：success 完成/收款、warning 待處理、danger 逾期/no-show、info 排定
    const props = defineProps<{ label: string; tone: 'success' | 'warning' | 'danger' | 'info' | 'muted' }>();
    const MAP = {
        success: ['bg-success/10 text-success', 'bg-success'],
        warning: ['bg-warning/10 text-warning', 'bg-warning'],
        danger: ['bg-danger/10 text-danger', 'bg-danger'],
        info: ['bg-info/10 text-info', 'bg-info'],
        muted: ['bg-gray-100 text-gray-500 dark:bg-gray-800', 'bg-gray-400'],
    } as const;
    const cls = computed(() => MAP[props.tone][0]);
    const dotCls = computed(() => MAP[props.tone][1]);
</script>
