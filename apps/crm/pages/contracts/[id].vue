<template>
    <div v-if="contract">
        <g-page-header :title="contract.no" :subtitle="contract.studentName" :breadcrumb="[{ label: $t('contracts.title'), to: '/contracts' }, { label: contract.no }]">
            <template #actions>
                <g-status-badge :label="statusLabel(contract.status)" :tone="statusTone(contract.status)" />
                <button v-if="contract.status === 'active' && can('contracts.void')" type="button" class="btn btn-outline-danger btn-sm" @click="showTerminate = true">{{ $t('contracts.terminate') }}</button>
            </template>
        </g-page-header>

        <div class="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <g-stat-card :label="$t('contracts.progress')" :value="`${contract.usedSessions}/${contract.totalSessions + contract.bonusSessions}`" :unit="$t('common.day')" />
            <g-stat-card :label="$t('students.colRemaining')" :value="contract.remainingSessions" tone="success" />
            <g-stat-card :label="$t('contracts.price')" :value="money(contract.price - contract.discount)" />
            <g-stat-card :label="$t('contracts.installments')" :value="`${contract.installmentsPaid}/${contract.installmentsTotal}`" :tone="contract.hasOverdue ? 'danger' : 'default'" />
        </div>

        <div class="mb-4 flex gap-1 border-b border-[#e0e6ed] dark:border-[#191e3a]">
            <button v-for="tb in tabs" :key="tb.key" type="button" class="border-b-2 px-4 py-2 text-sm font-semibold" :class="tab === tb.key ? 'border-primary text-primary' : 'border-transparent text-white-dark'" @click="tab = tb.key">{{ tb.label }}</button>
        </div>

        <!-- 分期 -->
        <div v-if="tab === 'installments'" class="panel">
            <table class="w-full text-sm">
                <thead><tr class="text-left text-xs uppercase text-white-dark"><th class="py-2">#</th><th>{{ $t('contracts.endDate') }}</th><th class="text-right">{{ $t('finance.amount') }}</th><th>{{ $t('common.status') }}</th><th></th></tr></thead>
                <tbody>
                    <tr v-for="ins in installmentList" :key="ins.id" class="border-t border-[#e0e6ed] dark:border-[#191e3a]">
                        <td class="py-2">{{ ins.seq }}</td>
                        <td :class="isOverdue(ins) ? 'text-danger' : ''">{{ fdate(ins.dueDate) }}<span v-if="isOverdue(ins)" class="ml-1 text-xs">({{ overdueDays(ins) }}d)</span></td>
                        <td class="text-right font-semibold">{{ money(ins.amount) }}</td>
                        <td><g-status-badge :label="insLabel(ins.status)" :tone="insTone(ins.status)" /></td>
                        <td class="text-right"><button v-if="ins.status === 'pending' && can('finance.manage')" type="button" class="btn btn-sm btn-outline-success" @click="collect(ins)">{{ $t('finance.collect') }}</button></td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- 上課與簽到（舉證視圖） -->
        <div v-else-if="tab === 'sessions'" class="panel">
            <div v-if="sessions.length" class="space-y-2">
                <div v-for="s in sessions" :key="s.id" class="flex items-center gap-3 rounded-lg border border-[#e0e6ed] p-3 dark:border-[#191e3a]">
                    <span class="text-sm">{{ fdate(s.startAt, true) }}</span>
                    <span class="flex-1 text-sm text-white-dark">{{ s.coachName }}</span>
                    <img v-if="s.signatureUrl" :src="s.signatureUrl" class="h-10 cursor-pointer rounded border" @click="lightbox = s.signatureUrl" />
                    <span v-else class="text-xs text-white-dark">—</span>
                </div>
            </div>
            <g-empty-state v-else emoji="📋" :title="$t('common.noData')" />
        </div>

        <!-- 內容 -->
        <div v-else class="panel space-y-2 text-sm">
            <div class="flex justify-between py-1 border-b border-[#e0e6ed] dark:border-[#191e3a]"><span class="text-white-dark">{{ $t('contracts.courseType') }}</span><span>{{ contract.courseTypeName }}</span></div>
            <div class="flex justify-between py-1 border-b border-[#e0e6ed] dark:border-[#191e3a]"><span class="text-white-dark">{{ $t('contracts.coach') }}</span><span>{{ contract.coachName || '—' }}</span></div>
            <div class="flex justify-between py-1 border-b border-[#e0e6ed] dark:border-[#191e3a]"><span class="text-white-dark">{{ $t('contracts.period') }}</span><span>{{ fdate(contract.startDate) }} — {{ contract.endDate ? fdate(contract.endDate) : '∞' }}</span></div>
            <div v-for="h in contract.statusHistory" :key="h.at" class="flex justify-between py-1 text-xs text-white-dark"><span>{{ h.from }} → {{ h.to }}</span><span>{{ fdate(h.at) }}{{ h.reason ? ` · ${h.reason}` : '' }}</span></div>
        </div>

        <g-drawer v-model="showTerminate" :title="$t('contracts.terminate')">
            <label class="mb-1 block text-sm font-semibold">{{ $t('contracts.terminateReason') }} *</label>
            <textarea v-model="terminateReason" rows="3" class="form-textarea" />
            <template #footer>
                <div class="flex justify-end gap-2">
                    <button type="button" class="btn btn-outline-primary" @click="showTerminate = false">{{ $t('common.cancel') }}</button>
                    <button type="button" class="btn btn-danger" :disabled="!terminateReason.trim()" @click="doTerminate">{{ $t('contracts.terminate') }}</button>
                </div>
            </template>
        </g-drawer>

        <div v-if="lightbox" class="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4" @click="lightbox = ''">
            <img :src="lightbox" class="max-h-[80vh] max-w-full rounded-lg bg-white" />
        </div>

        <collect-drawer v-model="showCollect" :installment-id="collectId" @done="load" />
    </div>
</template>

<script setup lang="ts">
    import type { ContractListItem } from '@gymcrm/api-client';
    import type { Installment } from '@gymcrm/schemas';
    import { formatCurrency, formatDate } from '@gymcrm/i18n';

    definePageMeta({ permission: 'contracts.view' });

    const api = useApi();
    const route = useRoute();
    const { can } = useCan();
    const { t, locale } = useI18n();

    const contract = ref<ContractListItem | null>(null);
    const installmentList = ref<Installment[]>([]);
    const sessions = ref<{ id: string; startAt: string; coachName: string; signatureUrl?: string }[]>([]);
    const tab = ref<'content' | 'installments' | 'sessions'>('installments');
    const showTerminate = ref(false);
    const terminateReason = ref('');
    const lightbox = ref('');
    const showCollect = ref(false);
    const collectId = ref('');

    const tabs = computed(() => [
        { key: 'content' as const, label: t('nav.contracts') },
        { key: 'installments' as const, label: t('contracts.installments') },
        { key: 'sessions' as const, label: t('students.tabSignatures') },
    ]);

    const money = (n: number) => formatCurrency(n, locale.value);
    const fdate = (s: string, withTime = false) => formatDate(s, { withTime });
    const statusLabel = (s: string) => t(`contracts.status${s.charAt(0).toUpperCase()}${s.slice(1)}`);
    const statusTone = (s: string) => (({ active: 'info', completed: 'success', draft: 'muted', terminated: 'danger', expired: 'warning' }) as const)[s] ?? 'muted';
    const insLabel = (s: string) => (({ pending: t('finance.notDue'), paid: t('common.saved'), waived: t('finance.waive') }) as Record<string, string>)[s] ?? s;
    const insTone = (s: string) => (({ pending: 'warning', paid: 'success', waived: 'muted' }) as const)[s] ?? 'muted';
    const today = new Date().toISOString().slice(0, 10);
    const isOverdue = (i: Installment) => i.status === 'pending' && i.dueDate < today;
    const overdueDays = (i: Installment) => Math.floor((new Date(today).getTime() - new Date(i.dueDate).getTime()) / 86400000);

    const collect = (ins: Installment) => {
        collectId.value = ins.id;
        showCollect.value = true;
    };

    async function load() {
        const id = route.params.id as string;
        contract.value = await api.contracts.get(id);
        installmentList.value = await api.contracts.installments(id);
        const sigs = await api.signatures.byContract(id);
        const sigMap = new Map<string, string>();
        for (const s of sigs) sigMap.set(s.bookingId, await api.files.getUrl(s.imageAssetId));
        const bookings = (await api.bookings.list({ pageSize: 100 })).data.filter((b) => b.contractId === id && b.status === 'completed');
        sessions.value = await Promise.all(bookings.map(async (b) => ({ id: b.id, startAt: b.startAt, coachName: b.coachName, signatureUrl: b.signatureId ? sigMap.get(b.id) : undefined })));
    }
    async function doTerminate() {
        await api.contracts.transition(route.params.id as string, 'terminated', terminateReason.value);
        showTerminate.value = false;
        await load();
    }
    onMounted(load);
</script>
