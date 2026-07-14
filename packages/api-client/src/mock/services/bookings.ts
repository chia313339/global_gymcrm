import {
    ApiError,
    remainingSessions,
    type Booking,
    type Contract,
    type ListQuery,
    type Paged,
} from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { applyListQuery, nowIso, overlaps, uid } from '../util';

export interface BookingListItem extends Booking {
    studentNames: string[];
    coachName: string;
    coachColor: string;
    branchName: string;
    courseTypeName: string;
    courseColor: string;
    durationMin: number;
    signed: boolean;
    hasRecord: boolean;
}

export interface BookingCreateInput {
    branchId: string;
    coachId: string;
    studentIds: string[];
    contractId?: string;
    courseTypeId: string;
    roomResourceId?: string;
    startAt: string;
    endAt: string;
    note?: string;
    /** 每週重複 N 週（產生實體 bookings） */
    repeatWeeks?: number;
    /** 衝突時強制建立（需 booking.manage＋前端確認） */
    force?: boolean;
}

export function createBookingService(engine: MockEngine) {
    const decorate = (b: Booking): BookingListItem => {
        const coach = engine.all('staff').find((s) => s.id === b.coachId);
        const ct = engine.all('courseTypes').find((c) => c.id === b.courseTypeId);
        return {
            ...b,
            studentNames: b.studentIds.map((id) => engine.all('students').find((s) => s.id === id)?.name ?? ''),
            coachName: coach?.name ?? '',
            coachColor: coach?.calendarColor ?? '#4361ee',
            branchName: engine.all('branches').find((x) => x.id === b.branchId)?.name ?? '',
            courseTypeName: ct?.name ?? '',
            courseColor: ct?.color ?? '#4361ee',
            durationMin: ct?.durationMin ?? 60,
            signed: !!b.signatureId,
            hasRecord: !!b.trainingRecordId,
        };
    };

    const visible = (): Booking[] => {
        const vis = engine.visibility('booking.view');
        let rows = engine.all('bookings');
        if (vis.branches !== 'all') {
            const set = new Set(vis.branches);
            rows = rows.filter((b) => set.has(b.branchId));
        }
        if (vis.ownOnly) rows = rows.filter((b) => b.coachId === vis.staffId);
        return rows;
    };

    /** 教練/場地時段衝突（頭尾相接不算撞；cancelled 不佔用） */
    const findConflict = (input: { coachId: string; roomResourceId?: string; startAt: string; endAt: string }, excludeId?: string): Booking | null => {
        return (
            engine.all('bookings').find(
                (b) =>
                    b.id !== excludeId &&
                    b.status !== 'cancelled' &&
                    (b.coachId === input.coachId || (!!input.roomResourceId && b.roomResourceId === input.roomResourceId)) &&
                    overlaps(input.startAt, input.endAt, b.startAt, b.endAt),
            ) ?? null
        );
    };

    /** 扣堂來源合約檢查（docs/07-crm/07 業務規則 🔒） */
    const assertContractCapacity = (contractId: string, courseTypeId: string, sessionsNeeded: number): Contract => {
        const contract = engine.byId('contracts', contractId);
        if (contract.status !== 'active') throw new ApiError('VALIDATION_FAILED', 'contract not active', { contractId: ['CONTRACT_NOT_ACTIVE'] });
        const ct = engine.byId('courseTypes', courseTypeId);
        const scheduledFuture = engine
            .all('bookings')
            .filter((b) => b.contractId === contractId && b.status === 'scheduled')
            .reduce((sum, b) => sum + engine.byId('courseTypes', b.courseTypeId).sessionCost, 0);
        if (remainingSessions(contract) - scheduledFuture < ct.sessionCost * sessionsNeeded) {
            throw new ApiError('CONTRACT_NO_SESSIONS_LEFT', contract.no);
        }
        return contract;
    };

    const deduct = (booking: Booking): void => {
        if (!booking.contractId || booking.deducted) return;
        const contract = engine.byId('contracts', booking.contractId);
        const ct = engine.byId('courseTypes', booking.courseTypeId);
        booking.deducted = true;
        booking.deductedSessions = ct.sessionCost;
        const used = contract.usedSessions + ct.sessionCost;
        const next: Contract = { ...contract, usedSessions: used, updatedAt: nowIso() };
        // 0 堂自動轉 completed（docs/07-crm/05）
        if (remainingSessions(next) <= 0 && next.status === 'active') {
            next.status = 'completed';
            next.statusHistory = [...next.statusHistory, { from: 'active', to: 'completed', at: nowIso(), by: engine.currentStaff().id, reason: 'sessions_exhausted' }];
        }
        engine.save('contracts', next);
    };

    return {
        async list(query: ListQuery = {}): Promise<Paged<BookingListItem>> {
            await engine.begin();
            let rows = visible();
            if (query.dateFrom) rows = rows.filter((b) => b.startAt >= `${query.dateFrom}T00:00:00`);
            if (query.dateTo) rows = rows.filter((b) => b.startAt <= `${query.dateTo}T23:59:59`);
            const f = { ...(query.filters ?? {}) };
            if (f.signed === 'no') {
                rows = rows.filter((b) => b.status === 'completed' && !b.signatureId);
                delete f.signed;
            }
            const decorated = rows.map(decorate);
            return applyListQuery(decorated, { ...query, filters: f, sort: query.sort ?? 'startAt:desc' }, ['coachName', 'studentNames', 'branchName']);
        },

        /** 行事曆扁平查詢（日期範圍必帶；filters: coachIds/studentId/courseTypeId） */
        async calendar(query: { from: string; to: string; branchId?: string; coachIds?: string[]; studentId?: string; courseTypeId?: string }): Promise<BookingListItem[]> {
            await engine.begin();
            // 以「當地日界」比對時間戳，而非字串比較：startAt 存為 UTC ISO（帶 Z），
            // 在 UTC+8 時區下清晨時段（如 07:00）其 UTC 字串會落在前一日，
            // 直接字串比較會漏掉這些預約，故轉為 epoch 毫秒比較。
            const fromMs = new Date(`${query.from}T00:00:00`).getTime();
            const toMs = new Date(`${query.to}T23:59:59.999`).getTime();
            let rows = visible().filter((b) => {
                const t = new Date(b.startAt).getTime();
                return t >= fromMs && t <= toMs;
            });
            if (query.branchId) rows = rows.filter((b) => b.branchId === query.branchId);
            if (query.coachIds?.length) rows = rows.filter((b) => query.coachIds!.includes(b.coachId));
            if (query.studentId) rows = rows.filter((b) => b.studentIds.includes(query.studentId!));
            if (query.courseTypeId) rows = rows.filter((b) => b.courseTypeId === query.courseTypeId);
            return rows.map(decorate);
        },

        async get(id: string): Promise<BookingListItem> {
            await engine.begin();
            const row = visible().find((b) => b.id === id);
            if (!row) throw new ApiError('NOT_FOUND', `bookings/${id}`);
            return decorate(row);
        },

        async create(input: BookingCreateInput): Promise<BookingListItem[]> {
            await engine.begin();
            engine.assertCan('booking.manage');
            if (input.startAt >= input.endAt) throw new ApiError('VALIDATION_FAILED', 'time range', { endAt: ['INVALID_RANGE'] });
            const weeks = Math.max(1, Math.min(input.repeatWeeks ?? 1, 12));
            if (input.contractId) assertContractCapacity(input.contractId, input.courseTypeId, weeks);

            const created: Booking[] = [];
            const groupId = weeks > 1 ? uid() : undefined;
            const now = nowIso();
            for (let w = 0; w < weeks; w++) {
                const shift = w * 7 * 86400000;
                const startAt = new Date(new Date(input.startAt).getTime() + shift).toISOString();
                const endAt = new Date(new Date(input.endAt).getTime() + shift).toISOString();
                const conflict = findConflict({ ...input, startAt, endAt });
                if (conflict && !input.force) {
                    const who = engine.all('staff').find((s) => s.id === conflict.coachId)?.name ?? '';
                    throw new ApiError('BOOKING_CONFLICT', `${who} ${conflict.startAt}`, { startAt: ['BOOKING_CONFLICT'] });
                }
                const booking: Booking = {
                    id: uid(),
                    orgId: engine.org().id,
                    createdAt: now,
                    updatedAt: now,
                    createdBy: engine.currentStaff().id,
                    branchId: input.branchId,
                    coachId: input.coachId,
                    studentIds: input.studentIds,
                    contractId: input.contractId,
                    courseTypeId: input.courseTypeId,
                    roomResourceId: input.roomResourceId,
                    startAt,
                    endAt,
                    status: 'scheduled',
                    deducted: false,
                    deductedSessions: 0,
                    recurrenceGroupId: groupId,
                    note: input.note ?? '',
                };
                engine.save('bookings', booking);
                created.push(booking);
            }
            return created.map(decorate);
        },

        /** 拖拉改期（scheduled 才可動；衝突退回） */
        async move(id: string, startAt: string, endAt: string): Promise<BookingListItem> {
            await engine.begin();
            engine.assertCan('booking.manage');
            const cur = engine.byId('bookings', id);
            if (cur.status !== 'scheduled') throw new ApiError('BOOKING_LOCKED', cur.status);
            const conflict = findConflict({ coachId: cur.coachId, roomResourceId: cur.roomResourceId, startAt, endAt }, id);
            if (conflict) throw new ApiError('BOOKING_CONFLICT', conflict.id);
            return decorate(engine.save('bookings', { ...cur, startAt, endAt, updatedAt: nowIso() }));
        },

        /** 完課：扣堂＋觸發 HUB 待簽到（docs/07-crm/07 狀態機） */
        async complete(id: string): Promise<BookingListItem> {
            await engine.begin();
            engine.assertCan('booking.complete');
            const cur = engine.byId('bookings', id);
            if (cur.status !== 'scheduled') throw new ApiError('BOOKING_LOCKED', cur.status);
            if (new Date(cur.startAt) > new Date()) {
                throw new ApiError('VALIDATION_FAILED', 'not started yet', { startAt: ['NOT_STARTED'] });
            }
            const now = nowIso();
            const next: Booking = { ...cur, status: 'completed', completedAt: now, updatedAt: now };
            deduct(next);
            return decorate(engine.save('bookings', next));
        },

        async markNoShow(id: string): Promise<BookingListItem> {
            await engine.begin();
            engine.assertCan('booking.complete');
            const cur = engine.byId('bookings', id);
            if (cur.status !== 'scheduled') throw new ApiError('BOOKING_LOCKED', cur.status);
            const now = nowIso();
            const next: Booking = { ...cur, status: 'no_show', updatedAt: now };
            if (engine.org().settings.noShowDeduct) deduct(next);
            return decorate(engine.save('bookings', next));
        },

        /**
         * 取消：時限內免費；逾時需選擇 mode（free=照常取消不扣 / no_show=視同未到）
         */
        async cancel(id: string, reason: string, mode?: 'free' | 'no_show'): Promise<BookingListItem> {
            await engine.begin();
            engine.assertCan('booking.manage');
            const cur = engine.byId('bookings', id);
            if (cur.status !== 'scheduled') throw new ApiError('BOOKING_LOCKED', cur.status);
            const hours = engine.org().settings.bookingCancelHours;
            const withinWindow = new Date(cur.startAt).getTime() - Date.now() >= hours * 3600000;
            if (!withinWindow && !mode) {
                throw new ApiError('BOOKING_CANCEL_WINDOW_PASSED', `${hours}h`);
            }
            const now = nowIso();
            if (!withinWindow && mode === 'no_show') {
                const next: Booking = { ...cur, status: 'no_show', cancelReason: reason, updatedAt: now };
                if (engine.org().settings.noShowDeduct) deduct(next);
                return decorate(engine.save('bookings', next));
            }
            return decorate(engine.save('bookings', { ...cur, status: 'cancelled', cancelledAt: now, cancelReason: reason, updatedAt: now }));
        },

        /** 批次取消（清單視圖；部分失敗回報） */
        async cancelMany(ids: string[], reason: string): Promise<{ ok: string[]; failed: { id: string; code: string }[] }> {
            await engine.begin();
            engine.assertCan('booking.manage');
            const ok: string[] = [];
            const failed: { id: string; code: string }[] = [];
            for (const id of ids) {
                try {
                    const cur = engine.byId('bookings', id);
                    if (cur.status !== 'scheduled') throw new ApiError('BOOKING_LOCKED', cur.status);
                    engine.save('bookings', { ...cur, status: 'cancelled', cancelledAt: nowIso(), cancelReason: reason, updatedAt: nowIso() });
                    ok.push(id);
                } catch (e) {
                    failed.push({ id, code: e instanceof ApiError ? e.code : 'INTERNAL_ERROR' });
                }
            }
            return { ok, failed };
        },
    };
}
