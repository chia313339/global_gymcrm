<template>
    <component :is="ApexChart" v-bind="$attrs" />
</template>

<script setup lang="ts">
    import { defineAsyncComponent } from 'vue';

    // 本地惰性載入：apexcharts（~500KB）只在真正渲染圖表的路由 chunk 才被 Vite 預載，
    // 不進初始/登入 bundle（GChart 僅用於儀表板/報表/學生詳情）。
    const ApexChart = defineAsyncComponent(() => import('vue3-apexcharts'));
    defineOptions({ inheritAttrs: false });
</script>
