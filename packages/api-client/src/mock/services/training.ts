import { ApiError, type Exercise, type ListQuery, type Paged, type TrainingItem, type TrainingRecord } from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { applyListQuery, nowIso, uid } from '../util';

export interface TrainingListItem {
    booking: { id: string; startAt: string; branchId: string; status: string; signed: boolean };
    record?: TrainingRecord;
    studentId: string;
    studentName: string;
    coachId: string;
    coachName: string;
    courseTypeName: string;
    summary: string;
    rating?: number;
}

export function createTrainingService(engine: MockEngine) {
    const exName = (id: string) => engine.all('exercises').find((e) => e.id === id)?.name ?? '';

    const summarize = (rec?: TrainingRecord): string => {
        if (!rec || !rec.items.length) return '';
        const parts = rec.items.slice(0, 2).map((it) => {
            if (it.type === 'cardio') return `${exName(it.exerciseId)} ${it.cardio?.durationMin ?? 0}min`;
            const top = it.sets[0];
            return `${exName(it.exerciseId)} ${it.sets.length}×${top?.reps ?? 0}${top?.weightKg ? `@${top.weightKg}kg` : ''}`;
        });
        const more = rec.items.length - 2;
        return parts.join('、') + (more > 0 ? ` +${more}` : '');
    };

    return {
        /** 訓練管理列表：以「completed booking」為主軸（可含未寫紀錄者） */
        async list(query: ListQuery = {}): Promise<Paged<TrainingListItem>> {
            await engine.begin();
            const vis = engine.visibility('training.view');
            let bookings = engine.all('bookings').filter((b) => b.status === 'completed');
            if (vis.branches !== 'all') {
                const set = new Set(vis.branches);
                bookings = bookings.filter((b) => set.has(b.branchId));
            }
            if (vis.ownOnly) bookings = bookings.filter((b) => b.coachId === vis.staffId);

            const f = { ...(query.filters ?? {}) };
            if (f.noRecord === 'true') {
                bookings = bookings.filter((b) => !b.trainingRecordId);
                delete f.noRecord;
            }
            if (query.dateFrom) bookings = bookings.filter((b) => b.startAt >= `${query.dateFrom}T00:00:00`);
            if (query.dateTo) bookings = bookings.filter((b) => b.startAt <= `${query.dateTo}T23:59:59`);

            const rows: TrainingListItem[] = bookings.map((b) => {
                const rec = b.trainingRecordId ? engine.all('trainingRecords').find((r) => r.id === b.trainingRecordId) : undefined;
                return {
                    booking: { id: b.id, startAt: b.startAt, branchId: b.branchId, status: b.status, signed: !!b.signatureId },
                    record: rec,
                    studentId: b.studentIds[0],
                    studentName: engine.all('students').find((s) => s.id === b.studentIds[0])?.name ?? '',
                    coachId: b.coachId,
                    coachName: engine.all('staff').find((s) => s.id === b.coachId)?.name ?? '',
                    courseTypeName: engine.all('courseTypes').find((c) => c.id === b.courseTypeId)?.name ?? '',
                    summary: summarize(rec),
                    rating: rec?.studentFeedback?.rating,
                };
            });
            return applyListQuery(rows, { ...query, filters: f, sort: query.sort ?? 'booking.startAt:desc' }, ['studentName', 'coachName']);
        },

        async byBooking(bookingId: string): Promise<TrainingRecord | null> {
            await engine.begin();
            engine.assertCan('training.view');
            return engine.all('trainingRecords').find((r) => r.bookingId === bookingId && !r.draft) ?? engine.all('trainingRecords').find((r) => r.bookingId === bookingId) ?? null;
        },

        async byStudent(studentId: string): Promise<TrainingRecord[]> {
            await engine.begin();
            engine.assertCan('training.view');
            return engine
                .all('trainingRecords')
                .filter((r) => r.studentId === studentId && !r.draft)
                .sort((a, b) => b.date.localeCompare(a.date));
        },

        /** 儲存訓練紀錄：未完課只能存草稿（docs/07-crm/06） */
        async save(bookingId: string, input: { items: TrainingItem[]; coachNote?: string; internalNote?: string; draft?: boolean }): Promise<TrainingRecord> {
            await engine.begin();
            engine.assertCan('training.manage');
            const booking = engine.byId('bookings', bookingId);
            const asDraft = input.draft ?? false;
            if (booking.status !== 'completed' && !asDraft) {
                throw new ApiError('VALIDATION_FAILED', 'booking not completed', { bookingId: ['NOT_COMPLETED_DRAFT_ONLY'] });
            }
            const existing = engine.all('trainingRecords').find((r) => r.bookingId === bookingId);
            const now = nowIso();
            const rec: TrainingRecord = {
                id: existing?.id ?? uid(),
                orgId: engine.org().id,
                createdAt: existing?.createdAt ?? now,
                updatedAt: now,
                createdBy: existing?.createdBy ?? engine.currentStaff().id,
                bookingId,
                studentId: booking.studentIds[0],
                coachId: booking.coachId,
                date: booking.startAt.slice(0, 10),
                items: input.items,
                coachNote: input.coachNote ?? existing?.coachNote ?? '',
                internalNote: input.internalNote ?? existing?.internalNote ?? '',
                draft: asDraft,
                studentFeedback: existing?.studentFeedback,
            };
            engine.save('trainingRecords', rec);
            if (!asDraft && booking.trainingRecordId !== rec.id) {
                engine.save('bookings', { ...booking, trainingRecordId: rec.id, updatedAt: now });
            }
            return rec;
        },

        /** 「複製上次」：同學生同動作最近一次的組數（含差值比較基準） */
        async lastSets(studentId: string, exerciseId: string, beforeDate?: string): Promise<{ date: string; sets: TrainingItem['sets'] } | null> {
            await engine.begin();
            engine.assertCan('training.view');
            const records = engine
                .all('trainingRecords')
                .filter((r) => r.studentId === studentId && !r.draft && (!beforeDate || r.date < beforeDate))
                .sort((a, b) => b.date.localeCompare(a.date));
            for (const rec of records) {
                const item = rec.items.find((i) => i.exerciseId === exerciseId && i.type === 'strength');
                if (item?.sets.length) return { date: rec.date, sets: item.sets };
            }
            return null;
        },

        // ---------- 動作庫 ----------
        async exercises(): Promise<Exercise[]> {
            await engine.begin();
            engine.actor();
            return engine.all('exercises').filter((e) => e.active);
        },

        async createExercise(input: { name: string; category: Exercise['category']; muscleGroups?: string[]; equipment?: string }): Promise<Exercise> {
            await engine.begin();
            engine.assertCan('training.manage');
            const now = nowIso();
            const row: Exercise = {
                id: uid(),
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                createdBy: engine.currentStaff().id,
                name: input.name,
                category: input.category,
                muscleGroups: input.muscleGroups ?? [],
                equipment: input.equipment,
                system: false,
                active: true,
            };
            return engine.save('exercises', row);
        },
    };
}
