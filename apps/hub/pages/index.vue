<template>
    <div v-if="data" class="space-y-4">
        <h1 class="text-lg font-bold">{{ $t('hub.hi', { name: data.studentName }) }}</h1>

        <!-- 待簽到 -->
        <div v-for="s in data.unsigned" :key="s.id" class="rounded-2xl bg-danger/10 p-4">
            <div class="mb-2 flex items-center gap-2 text-sm font-semibold text-danger">🔴 {{ $t('hub.pendingSign') }}</div>
            <p class="mb-3 text-sm">{{ fdate(s.startAt, true) }} · {{ s.coachName }}</p>
            <NuxtLink v-if="!data.readonly" :to="`/sessions/${s.id}/sign`" class="btn btn-danger w-full">✍️ {{ $t('hub.signNow') }}</NuxtLink>
        </div>

        <!-- 下一堂課 -->
        <div v-if="data.nextSession" class="rounded-2xl bg-primary p-5 text-white">
            <div class="mb-1 text-xs opacity-80">{{ $t('hub.nextSession') }}</div>
            <div class="text-xl font-bold">{{ fdate(data.nextSession.startAt, true) }}</div>
            <div class="mt-1 text-sm opacity-90">{{ data.nextSession.courseTypeName }} · {{ data.nextSession.coachName }}</div>
            <div class="text-sm opacity-90">{{ data.nextSession.branchName }}</div>
        </div>

        <!-- 剩餘堂數 -->
        <div v-for="c in data.contracts" :key="c.id" class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="flex items-center justify-between">
                <div>
                    <div class="text-sm text-white-dark">{{ c.courseTypeName }}</div>
                    <div class="text-2xl font-bold" :class="c.remaining <= c.lowThreshold ? 'text-warning' : 'text-primary'">{{ c.remaining }} <span class="text-sm font-normal text-white-dark">/ {{ c.total }}</span></div>
                </div>
                <div class="text-right text-xs text-white-dark">
                    <div>{{ $t('hub.remaining') }}</div>
                    <div v-if="c.endDate">{{ $t('hub.validUntil') }} {{ fdate(c.endDate) }}</div>
                </div>
            </div>
            <p v-if="c.remaining <= c.lowThreshold" class="mt-2 text-xs text-warning">{{ $t('hub.lowSessionHint') }}</p>
        </div>

        <!-- 本週課表 -->
        <div v-if="data.weekSessions.length" class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="mb-2 text-sm font-semibold">{{ $t('hub.thisWeek') }}</div>
            <div class="space-y-1">
                <div v-for="s in data.weekSessions" :key="s.id" class="flex items-center gap-2 text-sm">
                    <span class="h-2 w-2 rounded-full" :style="{ background: s.courseColor }" />
                    <span class="font-mono">{{ fdate(s.startAt, true) }}</span>
                    <span class="text-white-dark">{{ s.courseTypeName }}</span>
                </div>
            </div>
        </div>

        <!-- 最近訓練 -->
        <NuxtLink v-if="data.lastTraining" to="/training" class="block rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="mb-1 flex items-center justify-between">
                <span class="text-sm font-semibold">💪 {{ $t('hub.lastTraining') }}</span>
                <span class="text-xs text-primary">{{ $t('hub.viewTraining') }} →</span>
            </div>
            <p class="text-sm text-white-dark">{{ fdate(data.lastTraining.date) }} · {{ data.lastTraining.coachNote || `${data.lastTraining.itemCount} exercises` }}</p>
        </NuxtLink>

        <div v-if="!data.nextSession && !data.contracts.length" class="py-12 text-center text-white-dark">
            {{ $t('hub.noUpcoming') }}
        </div>
    </div>
</template>

<script setup lang="ts">
    import { formatDate } from '@gymcrm/i18n';

    definePageMeta({ layout: 'mobile' });
    const api = useApi();
    const data = ref<Awaited<ReturnType<typeof api.hub.dashboard>> | null>(null);
    const fdate = (s: string, wt = false) => formatDate(s, { withWeekday: !wt, withTime: wt });
    onMounted(async () => {
        data.value = await api.hub.dashboard();
    });
</script>
