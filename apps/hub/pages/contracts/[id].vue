<template>
    <div v-if="contract" class="space-y-4">
        <button type="button" class="text-sm text-white-dark" @click="$router.back()">← {{ $t('common.back') }}</button>

        <div class="rounded-2xl bg-primary p-5 text-white">
            <div class="text-sm opacity-80">{{ contract.courseTypeName }}</div>
            <div class="mt-1 text-3xl font-bold">{{ contract.remaining }} <span class="text-base font-normal opacity-80">/ {{ contract.total }}</span></div>
            <div class="mt-1 text-xs opacity-80">{{ contract.no }} · {{ contract.branchName }}</div>
        </div>

        <!-- 分期（中性） -->
        <div class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="mb-2 text-sm font-semibold">{{ $t('contracts.installments') }}</div>
            <div v-for="ins in contract.installments" :key="ins.seq" class="flex items-center justify-between py-1 text-sm">
                <span class="text-white-dark">{{ fdate(ins.dueDate) }}</span>
                <span class="font-semibold">{{ money(ins.amount) }}</span>
                <span>{{ ins.paid ? '✅' : '⬜' }}</span>
            </div>
        </div>

        <!-- 上課足跡 -->
        <div class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="mb-2 text-sm font-semibold">{{ $t('students.tabSessions') }}</div>
            <div v-for="s in contract.sessions" :key="s.id" class="flex items-center gap-2 py-1 text-sm">
                <span class="font-mono">{{ fdate(s.startAt, true) }}</span>
                <span class="flex-1 text-white-dark">{{ s.coachName }}</span>
                <span>{{ s.signed ? '✍️' : '' }}</span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { formatCurrency, formatDate } from '@gymcrm/i18n';

    definePageMeta({ layout: 'mobile' });
    const api = useApi();
    const route = useRoute();
    const { locale } = useI18n();
    const money = (n: number) => formatCurrency(n, locale.value);
    const fdate = (s: string, wt = false) => formatDate(s, { withTime: wt });

    const contract = ref<Awaited<ReturnType<typeof api.hub.myContracts>>[number] | null>(null);
    onMounted(async () => {
        const all = await api.hub.myContracts();
        contract.value = all.find((c) => c.id === route.params.id) ?? null;
    });
</script>
