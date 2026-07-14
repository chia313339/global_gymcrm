import {
    ApiError,
    remainingSessions,
    type Booking,
    type ShareGrant,
    type ShareScope,
    type Student,
    type TrainingRecord,
} from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { nowIso, uid } from '../util';
import { createSignatureService } from './signatures';

/** HUB 學生視角 service（docs/08-hub/*）。view-as 唯讀強制在此層，頁面無感知。 */
export function createHubService(engine: MockEngine) {
    const signatures = createSignatureService(engine);

    /** 目前檢視主體：本人或 view-as 對象（含授權 scope） */
    const subject = (): { student: Student; readonly: boolean; scopes: ShareScope[] } => {
        const actor = engine.actor();
        if (actor.type !== 'student') throw new ApiError('FORBIDDEN', 'student only');
        const me = engine.byId('students', actor.id);
        if (!actor.viewAsStudentId || actor.viewAsStudentId === actor.id) {
            return { student: me, readonly: false, scopes: ['training', 'contracts', 'health'] };
        }
        const grant = engine
            .all('shareGrants')
            .find((g) => g.ownerStudentId === actor.viewAsStudentId && g.granteeEmail.toLowerCase() === me.email.toLowerCase() && g.status === 'active');
        if (!grant) throw new ApiError('FORBIDDEN', 'grant revoked');
        return { student: engine.byId('students', actor.viewAsStudentId), readonly: true, scopes: grant.scopes };
    };

    const assertWritable = () => {
        const s = subject();
        if (s.readonly) throw new ApiError('FORBIDDEN', 'view-as is read-only');
        return s;
    };

    const assertScope = (s: { scopes: ShareScope[] }, scope: ShareScope) => {
        if (!s.scopes.includes(scope)) throw new ApiError('FORBIDDEN', `scope ${scope}`);
    };

    /** 學生可見的訓練紀錄白名單（internalNote 絕不出 HUB —— provider 層過濾） */
    const publicRecord = (r: TrainingRecord) => {
        const { internalNote: _hidden, ...rest } = r;
        return rest;
    };

    const decorateSession = (b: Booking) => {
        const coach = engine.all('staff').find((s) => s.id === b.coachId);
        const rec = b.trainingRecordId ? engine.all('trainingRecords').find((r) => r.id === b.trainingRecordId) : undefined;
        return {
            id: b.id,
            startAt: b.startAt,
            endAt: b.endAt,
            status: b.status,
            branchName: engine.all('branches').find((x) => x.id === b.branchId)?.name ?? '',
            roomName: b.roomResourceId ? engine.all('rooms').find((r) => r.id === b.roomResourceId)?.name : undefined,
            coachId: b.coachId,
            coachName: coach?.name ?? '',
            courseTypeName: engine.all('courseTypes').find((c) => c.id === b.courseTypeId)?.name ?? '',
            courseColor: engine.all('courseTypes').find((c) => c.id === b.courseTypeId)?.color ?? '#4361ee',
            signed: !!b.signatureId,
            hasRecord: !!rec && !rec.draft,
            rating: rec?.studentFeedback?.rating,
        };
    };

    const myBookings = (studentId: string) => engine.all('bookings').filter((b) => b.studentIds.includes(studentId));

    return {
        /** 全域 context：本人資料、可切換檢視清單（docs/08-hub/04） */
        async context() {
            await engine.begin();
            const actor = engine.actor();
            const me = engine.byId('students', actor.id);
            const views = engine
                .all('shareGrants')
                .filter((g) => g.granteeEmail.toLowerCase() === me.email.toLowerCase() && g.status === 'active')
                .map((g) => {
                    const owner = engine.all('students').find((s) => s.id === g.ownerStudentId);
                    return { studentId: g.ownerStudentId, name: owner?.name ?? '', scopes: g.scopes };
                });
            const s = subject();
            return {
                me: { id: me.id, name: me.name, email: me.email },
                viewing: { studentId: s.student.id, name: s.student.name, readonly: s.readonly, scopes: s.scopes },
                availableViews: views,
                hasOwnData: myBookings(me.id).length > 0 || engine.all('contracts').some((c) => c.studentId === me.id),
            };
        },

        /** 首頁聚合（docs/08-hub/01） */
        async dashboard() {
            await engine.begin();
            const s = subject();
            const now = new Date().toISOString();
            const bookings = myBookings(s.student.id);
            const canTraining = s.scopes.includes('training');
            const unsigned = canTraining
                ? bookings
                      .filter((b) => b.status === 'completed' && !b.signatureId)
                      .sort((a, b) => b.startAt.localeCompare(a.startAt))
                      .map(decorateSession)
                : [];
            const next = bookings
                .filter((b) => b.status === 'scheduled' && b.startAt >= now)
                .sort((a, b) => a.startAt.localeCompare(b.startAt))[0];
            const weekStart = new Date();
            weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7)); // 週一
            weekStart.setHours(0, 0, 0, 0);
            const weekEnd = new Date(weekStart.getTime() + 7 * 86400000);
            const weekSessions = bookings
                .filter((b) => b.status !== 'cancelled' && new Date(b.startAt) >= weekStart && new Date(b.startAt) < weekEnd)
                .map(decorateSession);
            const contracts = s.scopes.includes('contracts')
                ? engine
                      .all('contracts')
                      .filter((c) => c.studentId === s.student.id && c.status === 'active')
                      .map((c) => ({
                          id: c.id,
                          courseTypeName: engine.all('courseTypes').find((x) => x.id === c.courseTypeId)?.name ?? '',
                          total: c.totalSessions + c.bonusSessions,
                          used: c.usedSessions,
                          remaining: remainingSessions(c),
                          endDate: c.endDate,
                          lowThreshold: engine.org().settings.lowSessionThreshold,
                      }))
                : [];
            const lastRecord = canTraining
                ? engine
                      .all('trainingRecords')
                      .filter((r) => r.studentId === s.student.id && !r.draft)
                      .sort((a, b) => b.date.localeCompare(a.date))[0]
                : undefined;
            return {
                readonly: s.readonly,
                studentName: s.student.name,
                unsigned,
                nextSession: next ? decorateSession(next) : null,
                weekSessions,
                contracts,
                lastTraining: lastRecord ? { date: lastRecord.date, coachNote: lastRecord.coachNote, itemCount: lastRecord.items.length } : null,
            };
        },

        /** 訓練列表（docs/08-hub/02 A） */
        async sessions(query: { month?: string; filter?: 'all' | 'completed' | 'unsigned' | 'scheduled' } = {}) {
            await engine.begin();
            const s = subject();
            assertScope(s, 'training');
            let rows = myBookings(s.student.id).filter((b) => b.status !== 'cancelled');
            if (query.month) rows = rows.filter((b) => b.startAt.startsWith(query.month!));
            if (query.filter === 'completed') rows = rows.filter((b) => b.status === 'completed');
            if (query.filter === 'unsigned') rows = rows.filter((b) => b.status === 'completed' && !b.signatureId);
            if (query.filter === 'scheduled') rows = rows.filter((b) => b.status === 'scheduled');
            return rows.sort((a, b) => b.startAt.localeCompare(a.startAt)).map(decorateSession);
        },

        /** 訓練詳情（含紀錄白名單與簽名） */
        async sessionDetail(bookingId: string) {
            await engine.begin();
            const s = subject();
            assertScope(s, 'training');
            const booking = engine.byId('bookings', bookingId);
            if (!booking.studentIds.includes(s.student.id)) throw new ApiError('FORBIDDEN');
            const rec = booking.trainingRecordId ? engine.all('trainingRecords').find((r) => r.id === booking.trainingRecordId) : undefined;
            const sig = booking.signatureId ? engine.all('signatures').find((x) => x.id === booking.signatureId) : undefined;
            const contract = booking.contractId ? engine.all('contracts').find((c) => c.id === booking.contractId) : undefined;
            const exercises = engine.all('exercises');
            return {
                session: decorateSession(booking),
                readonly: s.readonly,
                record: rec && !rec.draft ? publicRecord(rec) : null,
                exerciseNames: Object.fromEntries(exercises.map((e) => [e.id, { name: e.name, nameI18n: e.nameI18n }])),
                signature: sig ? { id: sig.id, signedAt: sig.signedAt, imageAssetId: sig.imageAssetId } : null,
                contractInfo: contract
                    ? { deductedSessions: booking.deductedSessions, remaining: remainingSessions(contract), no: contract.no }
                    : null,
                feedbackEditable: !s.readonly && !!rec && !rec.draft && Date.now() - new Date(booking.endAt).getTime() < 7 * 86400000,
            };
        },

        /** 進步比較：同動作上一次數據（HUB 進步標記） */
        async previousSets(bookingId: string, exerciseId: string) {
            await engine.begin();
            const s = subject();
            assertScope(s, 'training');
            const booking = engine.byId('bookings', bookingId);
            const records = engine
                .all('trainingRecords')
                .filter((r) => r.studentId === s.student.id && !r.draft && r.date < booking.startAt.slice(0, 10))
                .sort((a, b) => b.date.localeCompare(a.date));
            for (const rec of records) {
                const item = rec.items.find((i) => i.exerciseId === exerciseId && i.type === 'strength');
                if (item?.sets.length) return { date: rec.date, topWeight: Math.max(...item.sets.map((x) => x.weightKg)) };
            }
            return null;
        },

        /** 手寫簽到（docs/08-hub/02 C 🔒） */
        async sign(bookingId: string, dataUrl: string, device: string) {
            await engine.begin();
            const s = assertWritable();
            return signatures.create(bookingId, s.student.id, dataUrl, device);
        },

        /** 課後回饋（7 天內可改） */
        async submitFeedback(bookingId: string, input: { rating: number; comment?: string; soreness?: number }) {
            await engine.begin();
            const s = assertWritable();
            const booking = engine.byId('bookings', bookingId);
            if (!booking.studentIds.includes(s.student.id)) throw new ApiError('FORBIDDEN');
            if (booking.status !== 'completed') throw new ApiError('VALIDATION_FAILED', 'not completed', { bookingId: ['NOT_COMPLETED'] });
            if (Date.now() - new Date(booking.endAt).getTime() > 7 * 86400000) {
                throw new ApiError('VALIDATION_FAILED', 'feedback window closed', { bookingId: ['FEEDBACK_LOCKED'] });
            }
            const rec = engine.all('trainingRecords').find((r) => r.bookingId === bookingId && !r.draft);
            if (!rec) throw new ApiError('NOT_FOUND', 'record');
            const now = nowIso();
            const next: TrainingRecord = { ...rec, studentFeedback: { rating: input.rating, comment: input.comment ?? '', soreness: input.soreness, submittedAt: now }, updatedAt: now };
            engine.save('trainingRecords', next);
            // 通知教練（docs/07-crm/06）
            engine.save('notifications', {
                id: uid(),
                orgId: rec.orgId,
                createdAt: now,
                updatedAt: now,
                userType: 'staff',
                userId: rec.coachId,
                type: 'feedback_received',
                title: `${s.student.name} 給了 ${input.rating} 星回饋`,
                body: input.comment ?? '',
                link: `/training/${bookingId}`,
            });
            return publicRecord(next);
        },

        /** 我的合約（唯讀、白名單：無折讓/內部備註/經手人；docs/08-hub/03） */
        async myContracts() {
            await engine.begin();
            const s = subject();
            assertScope(s, 'contracts');
            return engine
                .all('contracts')
                .filter((c) => c.studentId === s.student.id && c.status !== 'draft')
                .sort((a, b) => b.startDate.localeCompare(a.startDate))
                .map((c) => ({
                    id: c.id,
                    no: c.no,
                    courseTypeName: engine.all('courseTypes').find((x) => x.id === c.courseTypeId)?.name ?? '',
                    coachName: engine.all('staff').find((x) => x.id === c.coachId)?.name,
                    branchName: engine.all('branches').find((x) => x.id === c.branchId)?.name ?? '',
                    total: c.totalSessions + c.bonusSessions,
                    used: c.usedSessions,
                    remaining: remainingSessions(c),
                    startDate: c.startDate,
                    endDate: c.endDate,
                    status: c.status,
                    installments: engine
                        .all('installments')
                        .filter((i) => i.contractId === c.id)
                        .sort((a, b) => a.seq - b.seq)
                        .map((i) => ({ seq: i.seq, dueDate: i.dueDate, amount: i.amount, paid: i.status === 'paid' })), // 2C 中性顯示：無逾期字眼
                    sessions: myBookings(s.student.id)
                        .filter((b) => b.contractId === c.id && b.status === 'completed')
                        .sort((a, b) => b.startAt.localeCompare(a.startAt))
                        .map((b) => ({ id: b.id, startAt: b.startAt, coachName: engine.all('staff').find((x) => x.id === b.coachId)?.name ?? '', signed: !!b.signatureId })),
                }));
        },

        /** 我的教練（published 檔案；docs/08-hub/03） */
        async myCoaches() {
            await engine.begin();
            const s = subject();
            const coachIds = new Set<string>(s.student.coachIds);
            for (const c of engine.all('contracts').filter((c) => c.studentId === s.student.id && c.coachId)) coachIds.add(c.coachId!);
            return [...coachIds]
                .map((id) => engine.all('staff').find((x) => x.id === id))
                .filter((x): x is NonNullable<typeof x> => !!x && x.status !== 'left')
                .map((coach) => ({
                    id: coach.id,
                    name: coach.name,
                    published: coach.coachProfile?.published ?? false,
                    coverPhotoId: coach.coachProfile?.published ? coach.coachProfile.photoAssetIds[0] : undefined,
                    specialties: coach.coachProfile?.published ? coach.coachProfile.specialties : [],
                    sessionsTogether: myBookings(s.student.id).filter((b) => b.coachId === coach.id && b.status === 'completed').length,
                }));
        },

        async coachDetail(coachId: string) {
            await engine.begin();
            const s = subject();
            const coach = engine.byId('staff', coachId);
            const profile = coach.coachProfile;
            const together = myBookings(s.student.id).filter((b) => b.coachId === coachId && b.status === 'completed').length;
            if (!profile?.published) return { id: coach.id, name: coach.name, published: false, sessionsTogether: together };
            const ratings = engine
                .all('trainingRecords')
                .filter((r) => r.coachId === coachId && r.studentFeedback)
                .map((r) => r.studentFeedback!.rating);
            return {
                id: coach.id,
                name: coach.name,
                published: true,
                bio: profile.bio,
                specialties: profile.specialties,
                certifications: profile.certifications,
                experienceYears: profile.experienceYears,
                photoAssetIds: profile.photoAssetIds,
                socialLinks: profile.socialLinks,
                avgRating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
                sessionsTogether: together,
            };
        },

        // ---------- 個人資料（docs/08-hub/04 A：修改即同步 CRM） ----------
        async profile() {
            await engine.begin();
            const s = subject();
            assertScope(s, 'health');
            const st = s.student;
            return {
                id: st.id,
                name: st.name,
                email: st.email,
                phone: st.phone,
                birthday: st.birthday,
                gender: st.gender,
                branchName: engine.all('branches').find((b) => b.id === st.primaryBranchId)?.name ?? '',
                goals: st.healthProfile.goals,
                injuries: st.healthProfile.injuries,
                emergencyContact: st.healthProfile.emergencyContact,
            };
        },

        /** 可編輯白名單在 provider 強制（學生不可改 status/tags/email） */
        async updateProfile(patch: { name?: string; phone?: string; birthday?: string; gender?: Student['gender']; goals?: string[]; injuriesNote?: string; emergencyContact?: { name: string; phone: string; relation: string } }) {
            await engine.begin();
            const s = assertWritable();
            const cur = engine.byId('students', s.student.id);
            const next: Student = {
                ...cur,
                name: patch.name ?? cur.name,
                phone: patch.phone ?? cur.phone,
                birthday: patch.birthday ?? cur.birthday,
                gender: patch.gender ?? cur.gender,
                healthProfile: {
                    ...cur.healthProfile,
                    goals: patch.goals ?? cur.healthProfile.goals,
                    emergencyContact: patch.emergencyContact ?? cur.healthProfile.emergencyContact,
                    trainingNotes: patch.injuriesNote ?? cur.healthProfile.trainingNotes,
                },
                updatedAt: nowIso(),
            };
            engine.save('students', next);
            return next;
        },

        // ---------- 資料授權（docs/08-hub/04 B） ----------
        async shareGrants(): Promise<ShareGrant[]> {
            await engine.begin();
            const s = assertWritable(); // view-as 不可管理授權
            return engine.all('shareGrants').filter((g) => g.ownerStudentId === s.student.id && g.status !== 'revoked');
        },

        async createShareGrant(granteeEmail: string, scopes: ShareScope[]): Promise<ShareGrant> {
            await engine.begin();
            const s = assertWritable();
            const email = granteeEmail.trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError('VALIDATION_FAILED', 'email', { granteeEmail: ['INVALID_EMAIL'] });
            if (email === s.student.email.toLowerCase()) throw new ApiError('VALIDATION_FAILED', 'self', { granteeEmail: ['SELF_GRANT'] });
            if (!scopes.length) throw new ApiError('VALIDATION_FAILED', 'scopes', { scopes: ['REQUIRED'] });
            const dup = engine.all('shareGrants').find((g) => g.ownerStudentId === s.student.id && g.granteeEmail.toLowerCase() === email && g.status !== 'revoked');
            if (dup) throw new ApiError('VALIDATION_FAILED', 'dup', { granteeEmail: ['ALREADY_GRANTED'] });
            const now = nowIso();
            const grant: ShareGrant = {
                id: uid(),
                orgId: s.student.orgId,
                createdAt: now,
                updatedAt: now,
                ownerStudentId: s.student.id,
                granteeEmail: email,
                scopes,
                status: 'pending',
            };
            return engine.save('shareGrants', grant);
        },

        async revokeShareGrant(id: string): Promise<void> {
            await engine.begin();
            const s = assertWritable();
            const grant = engine.byId('shareGrants', id);
            if (grant.ownerStudentId !== s.student.id) throw new ApiError('FORBIDDEN');
            engine.save('shareGrants', { ...grant, status: 'revoked', updatedAt: nowIso() });
        },
    };
}
