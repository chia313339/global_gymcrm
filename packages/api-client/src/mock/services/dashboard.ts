import { remainingSessions } from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { todayStr } from '../util';

/** 儀表板一次回傳聚合 payload（docs/07-crm/01；避免頁面十次請求） */
export function createDashboardService(engine: MockEngine) {
    return {
        async load(branchId?: string) {
            await engine.begin();
            const staff = engine.currentStaff();
            const access = engine.access();
            const can = (p: Parameters<typeof access.permissions.has>[0]) => access.permissions.has(p);
            const today = todayStr();
            const monthStart = today.slice(0, 8) + '01';
            const orgSettings = engine.org().settings;

            // 可視範圍（財務類以 finance.view、課程類以 booking.view）
            const branchFilter = <T extends { branchId: string }>(rows: T[], perm: 'finance.view' | 'booking.view' | 'contracts.view' | 'students.view'): T[] => {
                if (!can(perm)) return [];
                let out = engine.scopeByBranch(rows, perm);
                if (branchId) out = out.filter((r) => r.branchId === branchId);
                return out;
            };

            // ---- KPI ----
            const entries = branchFilter(engine.all('ledgerEntries'), 'finance.view').filter((e) => e.status === 'normal');
            const revenueMonth = entries.filter((e) => e.kind === 'income' && e.date >= monthStart).reduce((s, e) => s + e.amount, 0);
            const contracts = branchFilter(engine.all('contracts'), 'contracts.view');
            const newContracts = contracts.filter((c) => c.status !== 'draft' && (c.signedAt ?? '').slice(0, 10) >= monthStart);
            const bookingsAll = branchFilter(engine.all('bookings'), 'booking.view');
            const myBookings = access.scopeOf('booking.view')?.level === 'own' ? bookingsAll.filter((b) => b.coachId === staff.id) : bookingsAll;
            const completedMonth = myBookings.filter((b) => b.status === 'completed' && (b.completedAt ?? b.startAt).slice(0, 10) >= monthStart);

            const pendingIns = can('finance.view')
                ? engine.all('installments').filter((i) => {
                      if (i.status !== 'pending') return false;
                      const c = contracts.find((x) => x.id === i.contractId);
                      return !!c;
                  })
                : [];
            const arOutstanding = pendingIns.reduce((s, i) => s + i.amount, 0);
            const arOverdue = pendingIns.filter((i) => i.dueDate < today).reduce((s, i) => s + i.amount, 0);

            // ---- 待辦 ----
            const unsignedCutoff = new Date(Date.now() - orgSettings.unsignedAlertHours * 3600000).toISOString();
            const unsigned = myBookings
                .filter((b) => b.status === 'completed' && !b.signatureId && (b.completedAt ?? b.endAt) < unsignedCutoff)
                .sort((a, b) => a.startAt.localeCompare(b.startAt))
                .map((b) => ({
                    bookingId: b.id,
                    startAt: b.startAt,
                    studentName: engine.all('students').find((s) => s.id === b.studentIds[0])?.name ?? '',
                    coachName: engine.all('staff').find((s) => s.id === b.coachId)?.name ?? '',
                }));
            const overdueItems = pendingIns
                .filter((i) => i.dueDate < today)
                .map((i) => {
                    const c = contracts.find((x) => x.id === i.contractId)!;
                    return {
                        installmentId: i.id,
                        contractId: c.id,
                        contractNo: c.no,
                        studentName: engine.all('students').find((s) => s.id === c.studentId)?.name ?? '',
                        amount: i.amount,
                        overdueDays: Math.floor((new Date(today).getTime() - new Date(i.dueDate).getTime()) / 86400000),
                    };
                })
                .sort((a, b) => b.overdueDays - a.overdueDays);
            const expiryLimit = new Date(Date.now() + orgSettings.contractExpiryAlertDays * 86400000).toISOString().slice(0, 10);
            const expiring = contracts
                .filter((c) => c.status === 'active' && c.endDate && c.endDate <= expiryLimit && c.endDate >= today)
                .map((c) => ({ contractId: c.id, contractNo: c.no, endDate: c.endDate!, studentName: engine.all('students').find((s) => s.id === c.studentId)?.name ?? '' }));
            const lowSessions = contracts
                .filter((c) => c.status === 'active' && remainingSessions(c) <= orgSettings.lowSessionThreshold)
                .map((c) => ({ contractId: c.id, contractNo: c.no, remaining: remainingSessions(c), studentName: engine.all('students').find((s) => s.id === c.studentId)?.name ?? '' }));
            const missingRecords = myBookings.filter((b) => b.status === 'completed' && !b.trainingRecordId).length;

            // ---- 今日課表（教練=自己；其他=範圍內） ----
            const todaySessions = myBookings
                .filter((b) => b.startAt.slice(0, 10) === today && b.status !== 'cancelled')
                .sort((a, b) => a.startAt.localeCompare(b.startAt))
                .map((b) => ({
                    id: b.id,
                    startAt: b.startAt,
                    status: b.status,
                    studentName: engine.all('students').find((s) => s.id === b.studentIds[0])?.name ?? '',
                    coachName: engine.all('staff').find((s) => s.id === b.coachId)?.name ?? '',
                    courseTypeName: engine.all('courseTypes').find((c) => c.id === b.courseTypeId)?.name ?? '',
                    coachColor: engine.all('staff').find((s) => s.id === b.coachId)?.calendarColor ?? '#4361ee',
                }));

            // ---- 圖表 ----
            const revenueTrend: { month: string; income: number; sessions: number }[] = [];
            if (can('finance.view')) {
                const now = new Date();
                for (let m = 5; m >= 0; m--) {
                    const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
                    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                    revenueTrend.push({
                        month,
                        income: entries.filter((e) => e.kind === 'income' && e.date.startsWith(month)).reduce((s, e) => s + e.amount, 0),
                        sessions: myBookings.filter((b) => b.status === 'completed' && (b.completedAt ?? b.startAt).startsWith(month)).length,
                    });
                }
            }
            const branchCompare = can('performance.view_org')
                ? engine
                      .all('branches')
                      .filter((b) => b.active)
                      .map((br) => ({
                          branchName: br.name,
                          income: engine
                              .all('ledgerEntries')
                              .filter((e) => e.branchId === br.id && e.status === 'normal' && e.kind === 'income' && e.date >= monthStart)
                              .reduce((s, e) => s + e.amount, 0),
                      }))
                : [];

            // ---- 教練個人 KPI ----
            const ratings = engine
                .all('trainingRecords')
                .filter((r) => r.coachId === staff.id && r.studentFeedback && r.date >= monthStart)
                .map((r) => r.studentFeedback!.rating);

            return {
                name: staff.name,
                kpis: {
                    revenueMonth,
                    newContractsCount: newContracts.length,
                    newContractAmount: newContracts.reduce((s, c) => s + c.price - c.discount, 0),
                    completedSessionsMonth: completedMonth.length,
                    arOutstanding,
                    arOverdue,
                    myStudents: engine.all('students').filter((s) => s.coachIds.includes(staff.id) && !s.archived).length,
                    myAvgRating: ratings.length ? Math.round((ratings.reduce((s, r) => s + r, 0) / ratings.length) * 10) / 10 : null,
                    missingRecords,
                },
                todos: {
                    unsigned: { count: unsigned.length, items: unsigned.slice(0, 5) },
                    overdue: { count: overdueItems.length, amount: overdueItems.reduce((s, i) => s + i.amount, 0), items: overdueItems.slice(0, 5) },
                    expiring: { count: expiring.length, items: expiring.slice(0, 5) },
                    lowSessions: { count: lowSessions.length, items: lowSessions.slice(0, 5) },
                },
                todaySessions,
                revenueTrend,
                branchCompare,
                onboarding: engine.all('students').length === 0,
            };
        },
    };
}
