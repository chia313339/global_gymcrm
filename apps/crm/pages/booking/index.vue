<template>
    <div>
        <g-page-header :title="$t('booking.title')">
            <template #actions>
                <NuxtLink to="/booking/list" class="btn btn-outline-primary btn-sm">{{ $t('booking.list') }}</NuxtLink>
                <button v-if="can('booking.manage')" type="button" class="btn btn-primary btn-sm" @click="openNew()"><icon-plus class="h-4 w-4 ltr:mr-1" />{{ $t('booking.newBooking') }}</button>
            </template>
        </g-page-header>

        <!-- 篩選 -->
        <div class="panel mb-4 !py-3">
            <div class="flex flex-wrap items-center gap-2">
                <select v-if="branches.length > 1" v-model="branchId" class="form-select w-auto text-sm" @change="reload">
                    <option value="">{{ $t('branches.title') }}: {{ $t('common.all') }}</option>
                    <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
                </select>
                <div class="flex flex-wrap gap-1">
                    <button v-for="c in coaches" :key="c.id" type="button" class="rounded-full px-2 py-1 text-xs" :style="coachChipStyle(c.id)" @click="toggleCoach(c.id)">{{ c.name }}</button>
                </div>
            </div>
        </div>

        <div class="panel">
            <client-only>
                <FullCalendar ref="cal" :options="calendarOptions" />
            </client-only>
        </div>

        <!-- 事件 popover -->
        <div v-if="selected" class="fixed inset-0 z-[65] flex items-center justify-center bg-black/40 p-4" @click.self="selected = null">
            <div class="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-[#0e1726]">
                <div class="mb-3 flex items-start justify-between">
                    <div>
                        <div class="text-lg font-bold">{{ selected.studentNames.join(', ') }}</div>
                        <div class="text-sm text-white-dark">{{ fdate(selected.startAt, true) }} · {{ selected.courseTypeName }}</div>
                        <div class="text-sm text-white-dark">{{ selected.coachName }} · {{ selected.branchName }}</div>
                    </div>
                    <g-status-badge :label="bkLabel(selected.status)" :tone="bkTone(selected.status)" />
                </div>
                <div class="flex flex-wrap gap-2">
                    <template v-if="selected.status === 'scheduled'">
                        <button v-if="can('booking.complete')" type="button" class="btn btn-sm btn-success" @click="complete">{{ $t('booking.complete') }}</button>
                        <button v-if="can('booking.complete')" type="button" class="btn btn-sm btn-outline-danger" @click="noShow">{{ $t('booking.noShow') }}</button>
                        <button v-if="can('booking.manage')" type="button" class="btn btn-sm btn-outline-warning" @click="cancelBk">{{ $t('booking.cancelBooking') }}</button>
                    </template>
                    <NuxtLink v-if="selected.status === 'completed' && can('training.manage')" :to="`/training/${selected.id}`" class="btn btn-sm btn-outline-primary">{{ $t('booking.writeRecord') }}</NuxtLink>
                    <button v-if="selected.signed" type="button" class="btn btn-sm btn-outline-primary" @click="viewSig">✍️ {{ $t('booking.viewSignature') }}</button>
                </div>
                <p v-if="actionError" class="mt-2 text-sm text-danger">{{ actionError }}</p>
            </div>
        </div>

        <div v-if="sigUrl" class="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4" @click="sigUrl = ''">
            <img :src="sigUrl" class="max-h-[70vh] rounded-lg bg-white" />
        </div>

        <quick-schedule-drawer v-model="showNew" :initial-start="newStart" :branch-id="branchId || defaultBranch" @saved="reload" />
    </div>
</template>

<script setup lang="ts">
    import dayGridPlugin from '@fullcalendar/daygrid';
    import interactionPlugin from '@fullcalendar/interaction';
    import timeGridPlugin from '@fullcalendar/timegrid';
    import type { BookingListItem } from '@gymcrm/api-client';
    import { ApiError } from '@gymcrm/schemas';
    import { formatDate } from '@gymcrm/i18n';

    definePageMeta({ permission: 'booking.view' });

    const api = useApi();
    const { can } = useCan();
    const { t } = useI18n();

    const events = ref<BookingListItem[]>([]);
    const branches = ref<{ id: string; name: string }[]>([]);
    const coaches = ref<{ id: string; name: string; color: string }[]>([]);
    const branchId = ref('');
    const activeCoaches = ref<Set<string>>(new Set());
    const selected = ref<BookingListItem | null>(null);
    const actionError = ref('');
    const sigUrl = ref('');
    const showNew = ref(false);
    const newStart = ref<string | undefined>();
    const cal = ref();
    let curRange = { from: '', to: '' };

    const defaultBranch = computed(() => branches.value[0]?.id ?? '');
    const fdate = (s: string, withTime = false) => formatDate(s, { withTime });
    const bkLabel = (s: string) => t(`booking.status${s.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')}`);
    const bkTone = (s: string) => (({ scheduled: 'info', completed: 'success', no_show: 'danger', cancelled: 'muted' }) as const)[s] ?? 'muted';

    const isMobile = computed(() => typeof window !== 'undefined' && window.innerWidth < 768);

    const fcEvents = computed(() =>
        events.value
            .filter((e) => activeCoaches.value.size === 0 || activeCoaches.value.has(e.coachId))
            .map((e) => ({
                id: e.id,
                title: `${e.studentNames.join(',')}`,
                start: e.startAt,
                end: e.endAt,
                backgroundColor: e.status === 'cancelled' ? '#c2c8d0' : e.coachColor,
                borderColor: e.coachColor,
                editable: e.status === 'scheduled',
                classNames: [`bk-${e.status}`],
            })),
    );

    const calendarOptions = computed(() => ({
        plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
        initialView: isMobile.value ? 'timeGridDay' : 'timeGridWeek',
        headerToolbar: { left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' },
        slotMinTime: '07:00:00',
        slotMaxTime: '22:00:00',
        allDaySlot: false,
        height: 'auto',
        nowIndicator: true,
        editable: can('booking.manage'),
        events: fcEvents.value,
        eventClick: (info: { event: { id: string } }) => {
            selected.value = events.value.find((e) => e.id === info.event.id) ?? null;
            actionError.value = '';
        },
        dateClick: (info: { dateStr: string }) => {
            if (!can('booking.manage')) return;
            newStart.value = info.dateStr;
            showNew.value = true;
        },
        datesSet: (info: { startStr: string; endStr: string }) => {
            curRange = { from: info.startStr.slice(0, 10), to: info.endStr.slice(0, 10) };
            reload();
        },
        eventDrop: async (info: { event: { id: string; startStr: string; endStr: string }; revert: () => void }) => {
            try {
                await api.bookings.move(info.event.id, new Date(info.event.startStr).toISOString(), new Date(info.event.endStr).toISOString());
                await reload();
            } catch {
                info.revert();
            }
        },
    }));

    const coachChipStyle = (id: string) => {
        const c = coaches.value.find((x) => x.id === id);
        const active = activeCoaches.value.size === 0 || activeCoaches.value.has(id);
        return active ? { background: c?.color, color: '#fff' } : { background: '#f1f2f3', color: '#888ea8' };
    };
    const toggleCoach = (id: string) => {
        const s = new Set(activeCoaches.value);
        if (s.has(id)) s.delete(id);
        else s.add(id);
        activeCoaches.value = s;
    };

    async function reload() {
        if (!curRange.from) return;
        events.value = await api.bookings.calendar({ from: curRange.from, to: curRange.to, branchId: branchId.value || undefined });
    }
    const openNew = () => {
        newStart.value = undefined;
        showNew.value = true;
    };
    async function complete() {
        if (!selected.value) return;
        try {
            await api.bookings.complete(selected.value.id);
            selected.value = null;
            await reload();
        } catch (e) {
            actionError.value = e instanceof ApiError ? t(`errors.${e.code}`) : '';
        }
    }
    async function noShow() {
        if (!selected.value) return;
        await api.bookings.markNoShow(selected.value.id);
        selected.value = null;
        await reload();
    }
    async function cancelBk() {
        if (!selected.value) return;
        const reason = window.prompt(t('booking.cancelBooking')) ?? '';
        if (!reason) return;
        try {
            await api.bookings.cancel(selected.value.id, reason);
            selected.value = null;
            await reload();
        } catch (e) {
            if (e instanceof ApiError && e.code === 'BOOKING_CANCEL_WINDOW_PASSED') {
                if (window.confirm(t('booking.cancelAsNoShow'))) {
                    await api.bookings.cancel(selected.value!.id, reason, 'no_show');
                    selected.value = null;
                    await reload();
                }
            }
        }
    }
    async function viewSig() {
        if (!selected.value?.signatureId) return;
        const sig = await api.signatures.get(selected.value.signatureId);
        sigUrl.value = await api.files.getUrl(sig.imageAssetId);
    }

    onMounted(async () => {
        branches.value = (await api.branches.list()).data.map((b) => ({ id: b.id, name: b.name }));
        coaches.value = (await api.staff.list({ pageSize: 100 })).data
            .filter((s) => s.assignments.some((a) => a.roleKey === 'coach'))
            .map((s) => ({ id: s.id, name: s.name, color: s.calendarColor }));
    });
</script>

<style>
    .fc .bk-completed { opacity: 0.65; }
    .fc .bk-no_show { background-image: repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.3) 4px, rgba(255,255,255,0.3) 8px); }
    .fc .bk-cancelled { text-decoration: line-through; opacity: 0.5; }
    .fc { font-size: 0.8rem; }
</style>
