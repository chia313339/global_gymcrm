import type { MockEngine } from '../engine';

/** 指標口徑統一引用 docs/02-data-model.md §9 —— 不得另算 */
export interface PeriodQuery {
    from: string; // YYYY-MM-DD
    to: string;
}
export interface BranchPerf {
    branchId: string;
    branchName: string;
    revenue: number;
    newContracts: number;
    newContractAmount: number;
    completedSessions: number;
    activeStudents: number;
    noShowRate: number;
    arOutstanding: number;
    arOverdue: number;
}
export interface CoachPerf {
    coachId: string;
    coachName: string;
    branchNames: string[];
    completedSessions: number;
    taughtHours: number;
    newContracts: number;
    newContractAmount: number;
    renewals: number;
    noShowRate: number;
    avgRating: number | null;
    missingRecords: number;
}

export function createPerformanceService(engine: MockEngine) {
    const inRange = (iso: string | undefined, q: PeriodQuery) => !!iso && iso.slice(0, 10) >= q.from && iso.slice(0, 10) <= q.to;

    const branchMetrics = (branchId: string, q: PeriodQuery): Omit<BranchPerf, 'branchId' | 'branchName'> => {
        const entries = engine.all('ledgerEntries').filter((e) => e.branchId === branchId && e.status === 'normal');
        const revenue = entries.filter((e) => e.kind === 'income' && e.date >= q.from && e.date <= q.to).reduce((s, e) => s + e.amount, 0);
        const contracts = engine.all('contracts').filter((c) => c.branchId === branchId);
        const newC = contracts.filter((c) => c.status !== 'draft' && inRange(c.signedAt, q));
        const bookings = engine.all('bookings').filter((b) => b.branchId === branchId);
        const completed = bookings.filter((b) => b.status === 'completed' && inRange(b.completedAt ?? b.startAt, q)).length;
        const noShow = bookings.filter((b) => b.status === 'no_show' && inRange(b.startAt, q)).length;
        const today = new Date().toISOString().slice(0, 10);
        const pending = engine.all('installments').filter((i) => {
            if (i.status !== 'pending') return false;
            const c = engine.all('contracts').find((x) => x.id === i.contractId);
            return c?.branchId === branchId;
        });
        return {
            revenue,
            newContracts: newC.length,
            newContractAmount: newC.reduce((s, c) => s + c.price - c.discount, 0),
            completedSessions: completed,
            activeStudents: engine.all('students').filter((s) => s.primaryBranchId === branchId && s.status === 'active' && !s.archived).length,
            noShowRate: completed + noShow ? Math.round((noShow / (completed + noShow)) * 1000) / 10 : 0,
            arOutstanding: pending.reduce((s, i) => s + i.amount, 0),
            arOverdue: pending.filter((i) => i.dueDate < today).reduce((s, i) => s + i.amount, 0),
        };
    };

    return {
        /** 企業總覽（performance.view_org） */
        async orgSummary(q: PeriodQuery) {
            await engine.begin();
            engine.assertCan('performance.view_org');
            const branches = engine.all('branches').filter((b) => b.active);
            const per = branches.map((b) => branchMetrics(b.id, q));
            const ratings = engine
                .all('trainingRecords')
                .filter((r) => r.studentFeedback && inRange(r.date, q))
                .map((r) => r.studentFeedback!.rating);
            return {
                revenue: per.reduce((s, x) => s + x.revenue, 0),
                newContractAmount: per.reduce((s, x) => s + x.newContractAmount, 0),
                newContracts: per.reduce((s, x) => s + x.newContracts, 0),
                completedSessions: per.reduce((s, x) => s + x.completedSessions, 0),
                activeStudents: per.reduce((s, x) => s + x.activeStudents, 0),
                arOutstanding: per.reduce((s, x) => s + x.arOutstanding, 0),
                arOverdue: per.reduce((s, x) => s + x.arOverdue, 0),
                avgRating: ratings.length ? Math.round((ratings.reduce((s, r) => s + r, 0) / ratings.length) * 10) / 10 : null,
            };
        },

        /** 分店排行（view_branch 以上；branch scope 者僅見自己分店） */
        async byBranch(q: PeriodQuery): Promise<BranchPerf[]> {
            await engine.begin();
            const rows = engine.scopeByBranch(
                engine.all('branches').filter((b) => b.active),
                'performance.view_branch',
                'id',
            );
            return rows.map((b) => ({ branchId: b.id, branchName: b.name, ...branchMetrics(b.id, q) }));
        },

        /** 教練排行 */
        async byCoach(q: PeriodQuery, branchId?: string): Promise<CoachPerf[]> {
            await engine.begin();
            const vis = engine.visibility('performance.view_own'); // 最低門檻；範圍再依層級縮
            const access = engine.access();
            const canBranch = access.permissions.has('performance.view_branch') || access.permissions.has('performance.view_org');

            const coachIds = new Set(engine.all('roleAssignments').filter((a) => a.roleKey === 'coach').map((a) => a.staffId));
            let bookings = engine.all('bookings');
            if (branchId) bookings = bookings.filter((b) => b.branchId === branchId);
            if (!canBranch) {
                coachIds.clear();
                coachIds.add(vis.staffId);
            } else if (vis.branches !== 'all') {
                const set = new Set(vis.branches);
                bookings = bookings.filter((b) => set.has(b.branchId));
            }

            const out: CoachPerf[] = [];
            for (const coachId of coachIds) {
                const staff = engine.all('staff').find((s) => s.id === coachId);
                if (!staff || staff.status === 'left') continue;
                const mine = bookings.filter((b) => b.coachId === coachId);
                const completed = mine.filter((b) => b.status === 'completed' && inRange(b.completedAt ?? b.startAt, q));
                const noShow = mine.filter((b) => b.status === 'no_show' && inRange(b.startAt, q));
                const hours = completed.reduce((s, b) => s + (new Date(b.endAt).getTime() - new Date(b.startAt).getTime()) / 3600000, 0);
                const contracts = engine.all('contracts').filter((c) => c.coachId === coachId && c.status !== 'draft' && inRange(c.signedAt, q));
                const renewals = contracts.filter((c) => engine.all('contracts').some((prev) => prev.id !== c.id && prev.studentId === c.studentId && prev.startDate < c.startDate)).length;
                const ratings = engine
                    .all('trainingRecords')
                    .filter((r) => r.coachId === coachId && r.studentFeedback && inRange(r.date, q))
                    .map((r) => r.studentFeedback!.rating);
                const missingRecords = completed.filter((b) => !b.trainingRecordId).length;
                const branchNames = [...new Set(engine.all('roleAssignments').filter((a) => a.staffId === coachId && a.branchId).map((a) => engine.all('branches').find((b) => b.id === a.branchId)?.name ?? ''))];
                out.push({
                    coachId,
                    coachName: staff.name,
                    branchNames,
                    completedSessions: completed.length,
                    taughtHours: Math.round(hours * 10) / 10,
                    newContracts: contracts.length,
                    newContractAmount: contracts.reduce((s, c) => s + c.price - c.discount, 0),
                    renewals,
                    noShowRate: completed.length + noShow.length ? Math.round((noShow.length / (completed.length + noShow.length)) * 1000) / 10 : 0,
                    avgRating: ratings.length ? Math.round((ratings.reduce((s, r) => s + r, 0) / ratings.length) * 10) / 10 : null,
                    missingRecords,
                });
            }
            return out.sort((a, b) => b.completedSessions - a.completedSessions);
        },

        /** 個人下鑽：月趨勢＋名下學生 */
        async coachDetail(coachId: string, q: PeriodQuery) {
            await engine.begin();
            const list = await this.byCoach(q);
            const me = list.find((c) => c.coachId === coachId);
            const students = engine
                .all('students')
                .filter((s) => s.coachIds.includes(coachId) && !s.archived)
                .map((s) => {
                    const active = engine.all('contracts').filter((c) => c.studentId === s.id && c.status === 'active');
                    const remaining = active.reduce((sum, c) => sum + c.totalSessions + c.bonusSessions - c.usedSessions, 0);
                    return { id: s.id, name: s.name, status: s.status, remaining };
                });
            const comments = engine
                .all('trainingRecords')
                .filter((r) => r.coachId === coachId && r.studentFeedback?.comment)
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 10)
                .map((r) => ({ date: r.date, rating: r.studentFeedback!.rating, comment: r.studentFeedback!.comment, studentName: engine.all('students').find((s) => s.id === r.studentId)?.name ?? '' }));
            return { summary: me ?? null, students, comments };
        },
    };
}
