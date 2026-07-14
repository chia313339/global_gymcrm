<template>
    <div v-if="student">
        <g-page-header :title="student.name" :breadcrumb="[{ label: $t('students.title'), to: '/students' }, { label: student.name }]">
            <template #actions>
                <button v-if="student.hubStatus !== 'activated' && can('students.manage')" type="button" class="btn btn-outline-primary btn-sm" @click="invite">{{ $t('students.invite') }}</button>
                <NuxtLink v-if="can('contracts.manage')" :to="`/contracts/new?studentId=${student.id}`" class="btn btn-primary btn-sm">{{ $t('contracts.addContract') }}</NuxtLink>
            </template>
        </g-page-header>

        <!-- 摘要卡 -->
        <div class="panel mb-4 flex flex-wrap items-center gap-4">
            <span class="grid h-14 w-14 place-content-center rounded-full bg-primary/10 text-xl font-bold text-primary">{{ student.name.slice(0, 1) }}</span>
            <div class="flex-1">
                <div class="flex items-center gap-2"><span class="text-lg font-bold">{{ student.name }}</span><g-status-badge :label="statusLabel(student.status)" :tone="statusTone(student.status)" /></div>
                <div class="text-sm text-white-dark">{{ student.email }} · {{ student.phone }}</div>
            </div>
            <div class="text-center">
                <div class="text-3xl font-bold text-primary">{{ student.remainingSessions }}</div>
                <div class="text-xs text-white-dark">{{ $t('students.colRemaining') }}</div>
            </div>
            <div class="text-center">
                <div class="text-sm" :class="student.hubStatus === 'activated' ? 'text-success' : 'text-white-dark'">{{ student.hubStatus === 'activated' ? $t('students.hubActivated') : $t('students.hubNotInvited') }}</div>
                <div class="text-xs text-white-dark">HUB</div>
            </div>
        </div>

        <div class="mb-4 flex gap-1 overflow-x-auto border-b border-[#e0e6ed] dark:border-[#191e3a]">
            <button v-for="tb in tabs" :key="tb.key" type="button" class="whitespace-nowrap border-b-2 px-4 py-2 text-sm font-semibold" :class="tab === tb.key ? 'border-primary text-primary' : 'border-transparent text-white-dark'" @click="tab = tb.key">{{ tb.label }}</button>
        </div>

        <!-- 健康資料 -->
        <div v-if="tab === 'health'" class="grid gap-4 lg:grid-cols-2">
            <div class="panel">
                <h3 class="mb-2 font-semibold">{{ $t('students.goals') }}</h3>
                <div class="mb-3 flex flex-wrap gap-1"><span v-for="g in student.healthProfile.goals" :key="g" class="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{{ g }}</span></div>
                <h3 class="mb-2 font-semibold">{{ $t('students.emergencyContact') }}</h3>
                <p class="text-sm">{{ student.healthProfile.emergencyContact.name }} · {{ student.healthProfile.emergencyContact.phone }}</p>
                <p v-if="student.healthProfile.trainingNotes" class="mt-2 rounded bg-warning/10 p-2 text-sm">{{ student.healthProfile.trainingNotes }}</p>
            </div>
            <div class="panel">
                <div class="mb-2 flex items-center justify-between">
                    <h3 class="font-semibold">{{ $t('students.tabHealth') }}</h3>
                    <button v-if="can('students.manage')" type="button" class="btn btn-sm btn-outline-primary" @click="showMeasure = true">{{ $t('students.addMeasurement') }}</button>
                </div>
                <client-only v-if="records.length"><apexchart type="line" height="220" :options="chartOptions" :series="chartSeries" /></client-only>
                <g-empty-state v-else emoji="📊" :title="$t('common.noData')" />
            </div>
        </div>

        <!-- 合約 -->
        <div v-else-if="tab === 'contracts'" class="panel">
            <div v-if="contracts.length" class="space-y-2">
                <NuxtLink v-for="c in contracts" :key="c.id" :to="`/contracts/${c.id}`" class="flex items-center justify-between rounded-lg border border-[#e0e6ed] p-3 dark:border-[#191e3a]">
                    <div><div class="font-mono text-xs">{{ c.no }}</div><div class="font-semibold">{{ c.courseTypeName }}</div></div>
                    <div class="text-right"><div class="font-bold text-primary">{{ c.remainingSessions }}/{{ c.totalSessions + c.bonusSessions }}</div><g-status-badge :label="cLabel(c.status)" :tone="cTone(c.status)" /></div>
                </NuxtLink>
            </div>
            <g-empty-state v-else emoji="📄" :title="$t('students.noContracts')" />
        </div>

        <!-- 上課紀錄 -->
        <div v-else-if="tab === 'sessions'" class="panel">
            <div v-if="sessions.length" class="space-y-1">
                <div v-for="s in sessions" :key="s.id" class="flex items-center gap-3 border-b border-[#e0e6ed] py-2 text-sm last:border-0 dark:border-[#191e3a]">
                    <span>{{ fdate(s.startAt, true) }}</span>
                    <span class="flex-1 text-white-dark">{{ s.courseTypeName }} · {{ s.coachName }}</span>
                    <g-status-badge :label="bkLabel(s.status)" :tone="bkTone(s.status)" />
                    <span>{{ s.signed ? '✍️' : '' }}</span>
                </div>
            </div>
            <g-empty-state v-else emoji="📋" :title="$t('common.noData')" />
        </div>

        <!-- 簽到紀錄（舉證） -->
        <div v-else-if="tab === 'signatures'" class="panel">
            <div v-if="signatures.length" class="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div v-for="sig in signatures" :key="sig.id" class="cursor-pointer rounded-lg border border-[#e0e6ed] p-2 dark:border-[#191e3a]" @click="lightbox = sig.url">
                    <img :src="sig.url" class="h-20 w-full rounded object-contain" />
                    <div class="mt-1 text-center text-xs text-white-dark">{{ fdate(sig.signedAt, true) }}</div>
                </div>
            </div>
            <g-empty-state v-else emoji="✍️" :title="$t('common.noData')" />
        </div>

        <div v-if="lightbox" class="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4" @click="lightbox = ''"><img :src="lightbox" class="max-h-[70vh] rounded-lg bg-white" /></div>

        <g-drawer v-model="showMeasure" :title="$t('students.addMeasurement')">
            <div class="space-y-3">
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.date') }}</label><input v-model="measure.date" type="date" class="form-input" /></div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('students.weight') }}</label><input v-model.number="measure.weightKg" type="number" class="form-input" /></div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('students.bodyFat') }}</label><input v-model.number="measure.bodyFatPct" type="number" class="form-input" /></div>
            </div>
            <template #footer><div class="flex justify-end gap-2"><button type="button" class="btn btn-outline-primary" @click="showMeasure = false">{{ $t('common.cancel') }}</button><button type="button" class="btn btn-primary" @click="saveMeasure">{{ $t('common.save') }}</button></div></template>
        </g-drawer>
    </div>
</template>

<script setup lang="ts">
    import type { ContractListItem, StudentListItem } from '@gymcrm/api-client';
    import type { HealthRecord } from '@gymcrm/schemas';
    import { formatDate } from '@gymcrm/i18n';

    definePageMeta({ permission: 'students.view' });
    const api = useApi();
    const route = useRoute();
    const { can } = useCan();
    const { t } = useI18n();

    const student = ref<StudentListItem | null>(null);
    const tab = ref<'health' | 'contracts' | 'sessions' | 'signatures'>('health');
    const records = ref<HealthRecord[]>([]);
    const contracts = ref<ContractListItem[]>([]);
    const sessions = ref<{ id: string; startAt: string; courseTypeName: string; coachName: string; status: string; signed: boolean }[]>([]);
    const signatures = ref<{ id: string; url: string; signedAt: string }[]>([]);
    const lightbox = ref('');
    const showMeasure = ref(false);
    const measure = ref({ date: new Date().toISOString().slice(0, 10), weightKg: undefined as number | undefined, bodyFatPct: undefined as number | undefined });

    const tabs = computed(() => [
        { key: 'health' as const, label: t('students.tabHealth') },
        { key: 'contracts' as const, label: t('students.tabContracts') },
        { key: 'sessions' as const, label: t('students.tabSessions') },
        { key: 'signatures' as const, label: t('students.tabSignatures') },
    ]);

    const fdate = (s: string, wt = false) => formatDate(s, { withTime: wt });
    const statusLabel = (s: string) => t(`students.status${s.charAt(0).toUpperCase()}${s.slice(1)}`);
    const statusTone = (s: string) => (({ active: 'success', trial: 'info', paused: 'warning', churned: 'muted' }) as const)[s] ?? 'muted';
    const cLabel = (s: string) => t(`contracts.status${s.charAt(0).toUpperCase()}${s.slice(1)}`);
    const cTone = (s: string) => (({ active: 'info', completed: 'success', draft: 'muted', terminated: 'danger', expired: 'warning' }) as const)[s] ?? 'muted';
    const bkLabel = (s: string) => t(`booking.status${s.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')}`);
    const bkTone = (s: string) => (({ scheduled: 'info', completed: 'success', no_show: 'danger', cancelled: 'muted' }) as const)[s] ?? 'muted';

    const chartSeries = computed(() => [
        { name: t('students.weight'), data: records.value.map((r) => r.weightKg ?? null) },
        { name: t('students.bodyFat'), data: records.value.map((r) => r.bodyFatPct ?? null) },
    ]);
    const chartOptions = computed(() => ({
        chart: { toolbar: { show: false }, fontFamily: 'inherit' },
        colors: ['#4361ee', '#e2a03f'],
        stroke: { curve: 'smooth', width: 2 },
        xaxis: { categories: records.value.map((r) => r.date.slice(5)) },
        grid: { borderColor: '#e0e6ed' },
        legend: { position: 'top' },
    }));

    async function invite() {
        await api.students.inviteToHub(student.value!.id);
        await load();
    }
    async function saveMeasure() {
        await api.students.addHealthRecord({ studentId: student.value!.id, date: measure.value.date, weightKg: measure.value.weightKg, bodyFatPct: measure.value.bodyFatPct, note: '' });
        showMeasure.value = false;
        records.value = await api.students.healthRecords(student.value!.id);
    }

    async function load() {
        const id = route.params.id as string;
        student.value = await api.students.get(id);
        records.value = await api.students.healthRecords(id);
        contracts.value = await api.contracts.byStudent(id);
        const bookings = (await api.bookings.list({ pageSize: 100 })).data.filter((b) => b.studentIds.includes(id));
        sessions.value = bookings.sort((a, b) => b.startAt.localeCompare(a.startAt)).map((b) => ({ id: b.id, startAt: b.startAt, courseTypeName: b.courseTypeName, coachName: b.coachName, status: b.status, signed: b.signed }));
        const sigs = await api.signatures.byStudent(id);
        signatures.value = await Promise.all(sigs.map(async (s) => ({ id: s.id, url: await api.files.getUrl(s.imageAssetId), signedAt: s.signedAt })));
    }
    onMounted(load);
</script>
