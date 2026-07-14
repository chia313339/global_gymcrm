<template>
    <div>
        <g-page-header :title="greeting" :subtitle="todayLabel">
            <template #actions>
                <select v-if="branches.length > 1" v-model="branchId" class="form-select w-auto text-sm" :aria-label="$t('a11y.filterBranch')" @change="load">
                    <option value="">{{ $t('common.all') }}</option>
                    <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
                </select>
            </template>
        </g-page-header>

        <div v-if="loading" class="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div v-for="i in 4" :key="i" class="h-24 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
        </div>

        <template v-else-if="data">
            <!-- KPI -->
            <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <g-stat-card v-if="showFinance" :label="$t('dashboard.kpiRevenue')" :value="money(data.kpis.revenueMonth)" />
                <g-stat-card
                    :label="$t('dashboard.kpiNewContracts')"
                    :value="data.kpis.newContractsCount"
                    :hint="money(data.kpis.newContractAmount)"
                />
                <g-stat-card :label="$t('dashboard.kpiCompleted')" :value="data.kpis.completedSessionsMonth" :unit="$t('common.day')" />
                <g-stat-card
                    v-if="showFinance"
                    :label="$t('dashboard.kpiReceivables')"
                    :value="money(data.kpis.arOutstanding)"
                    :tone="data.kpis.arOverdue > 0 ? 'danger' : 'default'"
                    :hint="data.kpis.arOverdue > 0 ? `${$t('nav.finance')}: ${money(data.kpis.arOverdue)}` : ''"
                />
                <g-stat-card v-if="!showFinance" :label="$t('dashboard.kpiMyStudents')" :value="data.kpis.myStudents" />
                <g-stat-card
                    v-if="!showFinance && data.kpis.myAvgRating !== null"
                    :label="$t('dashboard.kpiRating')"
                    :value="`★ ${data.kpis.myAvgRating}`"
                    tone="warning"
                />
            </div>

            <div class="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
                <!-- 左：圖表 + 待辦 -->
                <div class="space-y-5 lg:col-span-2">
                    <div v-if="data.revenueTrend.length" class="panel">
                        <h2 class="mb-3 text-base font-semibold">{{ $t('dashboard.revenueTrend') }}</h2>
                        <client-only><g-chart type="area" height="260" :options="trendOptions" :series="trendSeries" /></client-only>
                    </div>

                    <div class="panel">
                        <h2 class="mb-3 text-base font-semibold">{{ $t('dashboard.todos') }}</h2>
                        <div class="space-y-2">
                            <div v-for="todo in todoList" :key="todo.key" class="flex items-center justify-between rounded-lg border border-[#e0e6ed] p-3 dark:border-[#191e3a]">
                                <div class="flex items-center gap-3">
                                    <span class="grid h-9 w-9 place-content-center rounded-full text-lg" :class="todo.count ? 'bg-warning/10' : 'bg-success/10'">{{ todo.emoji }}</span>
                                    <div>
                                        <div class="text-sm font-semibold">{{ todo.label }}</div>
                                        <div class="text-xs text-white-dark">{{ todo.sub }}</div>
                                    </div>
                                </div>
                                <NuxtLink v-if="todo.count" :to="todo.to" class="btn btn-sm btn-outline-primary">{{ todo.count }}</NuxtLink>
                                <span v-else class="text-success">✓</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 右：今日課表 + 快速動作 -->
                <div class="space-y-5">
                    <div class="panel">
                        <h2 class="mb-3 text-base font-semibold">{{ $t('dashboard.todaySchedule') }}</h2>
                        <div v-if="data.todaySessions.length" class="space-y-2">
                            <div v-for="s in data.todaySessions" :key="s.id" class="flex items-center gap-3 rounded-lg border-l-4 bg-gray-50 p-2 text-sm dark:bg-[#1a2941]" :style="{ borderColor: s.coachColor }">
                                <span class="font-mono font-semibold">{{ time(s.startAt) }}</span>
                                <div class="flex-1">
                                    <div class="font-semibold">{{ s.studentName }}</div>
                                    <div class="text-xs text-white-dark">{{ s.courseTypeName }} · {{ s.coachName }}</div>
                                </div>
                            </div>
                        </div>
                        <p v-else class="py-6 text-center text-sm text-white-dark">{{ $t('dashboard.noSessionsToday') }}</p>
                    </div>

                    <div class="panel">
                        <h2 class="mb-3 text-base font-semibold">{{ $t('dashboard.quickActions') }}</h2>
                        <div class="grid grid-cols-2 gap-2">
                            <NuxtLink v-if="can('booking.manage')" to="/booking" class="btn btn-outline-primary btn-sm">＋ {{ $t('nav.booking') }}</NuxtLink>
                            <NuxtLink v-if="can('students.manage')" to="/students" class="btn btn-outline-primary btn-sm">＋ {{ $t('nav.students') }}</NuxtLink>
                            <NuxtLink v-if="can('contracts.manage')" to="/contracts/new" class="btn btn-outline-primary btn-sm">＋ {{ $t('nav.contracts') }}</NuxtLink>
                            <NuxtLink v-if="can('finance.manage')" to="/finance/receivables" class="btn btn-outline-primary btn-sm">＋ {{ $t('nav.finance') }}</NuxtLink>
                        </div>
                    </div>
                </div>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
    import { formatCurrency, formatDate, formatTime } from '@gymcrm/i18n';
    import { useSessionStore } from '~/stores/session';

    const api = useApi();
    const session = useSessionStore();
    const { can } = useCan();
    const { t, locale } = useI18n();

    const loading = ref(true);
    const data = ref<Awaited<ReturnType<typeof api.dashboard.load>> | null>(null);
    const branches = ref<{ id: string; name: string }[]>([]);
    const branchId = ref('');

    const showFinance = computed(() => can('finance.view'));
    const money = (n: number) => formatCurrency(n, locale.value);
    const time = (iso: string) => formatTime(iso);
    const greeting = computed(() => t('dashboard.greeting', { name: session.session?.name ?? '' }));
    const todayLabel = computed(() => formatDate(new Date(), { withWeekday: true }));

    const todoList = computed(() => {
        if (!data.value) return [];
        const d = data.value.todos;
        return [
            { key: 'unsigned', emoji: '✍️', label: t('dashboard.todoUnsigned'), count: d.unsigned.count, sub: '> 24h', to: '/booking/list?signed=no' },
            { key: 'overdue', emoji: '💰', label: t('dashboard.todoOverdue'), count: d.overdue.count, sub: money(d.overdue.amount), to: '/finance/receivables' },
            { key: 'expiring', emoji: '📅', label: t('dashboard.todoExpiring'), count: d.expiring.count, sub: '', to: '/contracts' },
            { key: 'low', emoji: '⚡', label: t('dashboard.todoLowSessions'), count: d.lowSessions.count, sub: '', to: '/contracts' },
        ].filter((x) => showFinance.value || (x.key !== 'overdue' && x.key !== 'expiring'));
    });

    const trendSeries = computed(() => [
        { name: t('dashboard.kpiRevenue'), data: data.value?.revenueTrend.map((r) => r.income) ?? [] },
    ]);
    const trendOptions = computed(() => ({
        chart: { toolbar: { show: false }, fontFamily: 'inherit' },
        colors: ['#4361ee'],
        dataLabels: { enabled: false },
        stroke: { curve: 'smooth', width: 2 },
        xaxis: { categories: data.value?.revenueTrend.map((r) => r.month.slice(5)) ?? [] },
        yaxis: { labels: { formatter: (v: number) => `${Math.round(v / 1000)}k` } },
        fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0.05 } },
        grid: { borderColor: '#e0e6ed' },
        tooltip: { y: { formatter: (v: number) => money(v) } },
    }));

    async function load() {
        loading.value = true;
        try {
            data.value = await api.dashboard.load(branchId.value || undefined);
        } finally {
            loading.value = false;
        }
    }

    onMounted(async () => {
        if (can('branches.view') || can('performance.view_org')) {
            try {
                branches.value = (await api.branches.list()).data.map((b) => ({ id: b.id, name: b.name }));
            } catch {
                /* ignore */
            }
        }
        await load();
    });
</script>
