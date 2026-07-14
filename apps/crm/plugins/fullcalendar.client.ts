import { defineAsyncComponent } from 'vue';

// 惰性註冊：FullCalendar 只在預約頁渲染時載入，不進初始 bundle。
export default defineNuxtPlugin((nuxtApp) => {
    nuxtApp.vueApp.component(
        'FullCalendar',
        defineAsyncComponent(() => import('@fullcalendar/vue3')),
    );
});
