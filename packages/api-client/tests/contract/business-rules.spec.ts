import { describe, expect, it } from 'vitest';
import { BR } from './deps';
import { createTestClient, EMAILS } from './helpers';

describe('契約測試：業務規則', () => {
    it('排課衝突：同教練時段重疊擋下、頭尾相接放行（T-4.3）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.manager);
        const ct = (await t.api.contracts.courseTypes()).find((c) => c.name === '體驗課')!;
        const base = new Date();
        base.setDate(base.getDate() + 30); // 遠未來避開 seed
        base.setHours(10, 0, 0, 0);
        const at = (h: number) => new Date(base.getTime() + h * 3600000).toISOString();
        const mk = (startH: number, endH: number, force = false) =>
            t.api.bookings.create({
                branchId: BR.xinyi,
                coachId: 'st-coach-bella',
                studentIds: ['stu-01'],
                courseTypeId: ct.id,
                startAt: at(startH),
                endAt: at(endH),
                force,
            });
        await mk(0, 1);
        await expect(mk(0.5, 1.5)).rejects.toMatchObject({ code: 'BOOKING_CONFLICT' });
        await mk(1, 2); // 頭尾相接不算撞
        const forced = await mk(0.5, 1.5, true); // 強制建立（需權限＋確認）
        expect(forced[0].status).toBe('scheduled');
    });

    it('取消時限：時限外需選擇 free/no_show；no_show 依設定扣堂（T-4.5）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.manager);
        const ct = (await t.api.contracts.courseTypes()).find((c) => c.name === '一對一私教')!;
        const student = await t.api.students.create({ name: '取消測試', email: 'cancel@student.demo', primaryBranchId: BR.xinyi });
        const today = new Date().toISOString().slice(0, 10);
        const contract = await t.api.contracts.create({
            studentId: student.id,
            branchId: BR.xinyi,
            courseTypeId: ct.id,
            coachId: 'st-coach-bella',
            totalSessions: 10,
            price: 18000,
            startDate: today,
            installments: [{ dueDate: today, amount: 18000 }],
        });
        // 2 小時後開課（時限 8 小時內）
        const [b] = await t.api.bookings.create({
            branchId: BR.xinyi,
            coachId: 'st-coach-bella',
            studentIds: [student.id],
            contractId: contract.id,
            courseTypeId: ct.id,
            startAt: new Date(Date.now() + 2 * 3600000).toISOString(),
            endAt: new Date(Date.now() + 3 * 3600000).toISOString(),
        });
        await expect(t.api.bookings.cancel(b.id, '臨時有事')).rejects.toMatchObject({ code: 'BOOKING_CANCEL_WINDOW_PASSED' });
        const asNoShow = await t.api.bookings.cancel(b.id, '臨時有事', 'no_show');
        expect(asNoShow.status).toBe('no_show');
        expect((await t.api.contracts.get(contract.id)).usedSessions).toBe(1); // noShowDeduct=true
    });

    it('行事曆日界：清晨時段預約在當地日仍可查得（UTC+ 時區邊界回歸）', async () => {
        // 迴歸：startAt 存為 UTC ISO，UTC+8 下清晨（如 07:00）其 UTC 字串落在前一日，
        // 舊字串比較會漏掉這些預約。calendar 應以當地日界比對時間戳。
        const t = createTestClient();
        await t.loginStaff(EMAILS.manager);
        const ct = (await t.api.contracts.courseTypes()).find((c) => c.name === '體驗課')!;
        const day = new Date();
        day.setDate(day.getDate() + 50); // 遠未來避開 seed
        day.setHours(7, 0, 0, 0); // 當地清晨 07:00
        const dayStr = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
        const [b] = await t.api.bookings.create({
            branchId: BR.xinyi,
            coachId: 'st-coach-bella',
            studentIds: ['stu-03'],
            courseTypeId: ct.id,
            startAt: day.toISOString(),
            endAt: new Date(day.getTime() + 3600000).toISOString(),
        });
        const rows = await t.api.bookings.calendar({ from: dayStr, to: dayStr, branchId: BR.xinyi });
        expect(rows.map((r) => r.id)).toContain(b.id);
    });

    it('每週重複：產生 N 筆實體、可獨立取消（T-4.3）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.manager);
        const ct = (await t.api.contracts.courseTypes()).find((c) => c.name === '體驗課')!;
        const start = new Date();
        start.setDate(start.getDate() + 40);
        start.setHours(9, 0, 0, 0);
        const created = await t.api.bookings.create({
            branchId: BR.xinyi,
            coachId: 'st-mgr-xinyi',
            studentIds: ['stu-02'],
            courseTypeId: ct.id,
            startAt: start.toISOString(),
            endAt: new Date(start.getTime() + 3600000).toISOString(),
            repeatWeeks: 4,
        });
        expect(created.length).toBe(4);
        await t.api.bookings.cancel(created[1].id, '不需要');
        const rest = await Promise.all(created.map((b) => t.api.bookings.get(b.id)));
        expect(rest.filter((b) => b.status === 'scheduled').length).toBe(3);
    });

    it('分期試算驗證：總和不符擋下（T-3.4）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        const ct = (await t.api.contracts.courseTypes())[0];
        const today = new Date().toISOString().slice(0, 10);
        await expect(
            t.api.contracts.create({
                studentId: 'stu-01',
                branchId: BR.xinyi,
                courseTypeId: ct.id,
                totalSessions: 10,
                price: 30000,
                startDate: today,
                installments: [
                    { dueDate: today, amount: 15000 },
                    { dueDate: today, amount: 14000 }, // 差 1000
                ],
            }),
        ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    });

    it('部分收款：拆出剩餘新期（T-3.8）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        const receivables = await t.api.finance.receivables();
        const target = receivables.items.find((i) => i.amount >= 10000)!;
        const before = (await t.api.contracts.installments(target.contractId)).length;
        await t.api.finance.payInstallment(target.id, { amount: 6000 });
        const after = await t.api.contracts.installments(target.contractId);
        expect(after.length).toBe(before + 1);
        const rest = after.find((i) => i.status === 'pending' && i.seq === target.seq && i.note.includes('部分收款'));
        expect(rest?.amount).toBe(target.amount - 6000);
        expect(rest?.dueDate).toBe(target.dueDate);
    });

    it('自訂欄位：系統欄位不可刪/停用；有資料欄位轉停用（T-2.10）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        const fields = await t.api.admin.fields.list('student');
        const sys = fields.find((f) => f.system)!;
        await expect(t.api.admin.fields.delete(sys.id)).rejects.toMatchObject({ code: 'SYSTEM_PROTECTED' });
        const referral = fields.find((f) => f.key === 'referral_source')!;
        const result = await t.api.admin.fields.delete(referral.id); // seed 有學生填值
        expect(result.deactivatedInstead).toBe(true);
    });

    it('CSV 匯入：部分錯誤 → 匯入合格列＋精確錯誤報告（T-2.12）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        const rows = [
            { name: '好學生一', email: 'csv1@student.demo', branch: '台北信義店' },
            { name: '', email: 'csv2@student.demo', branch: '台北信義店' }, // name 缺
            { name: '壞信箱', email: 'not-an-email', branch: '台北信義店' }, // email 格式
            { name: '重複信箱', email: 'mia@student.demo', branch: '台北信義店' }, // 庫內重複
            { name: '好學生二', email: 'csv5@student.demo', branch: 'XY' }, // 代碼也可
            { name: '壞分店', email: 'csv6@student.demo', branch: '不存在店' },
        ];
        const report = await t.api.admin.importCsv('student', rows, { commit: true });
        expect(report.total).toBe(6);
        expect(report.imported).toBe(2);
        expect(report.errors).toContainEqual({ row: 2, field: 'name', code: 'REQUIRED' });
        expect(report.errors).toContainEqual({ row: 3, field: 'email', code: 'INVALID_EMAIL' });
        expect(report.errors).toContainEqual({ row: 4, field: 'email', code: 'EMAIL_TAKEN' });
        expect(report.errors).toContainEqual({ row: 6, field: 'branch', code: 'UNKNOWN_BRANCH' });
        expect((await t.api.students.list({ search: 'csv1@' })).data.length).toBe(1);
    });

    it('分店：建立者自動店長＋訂閱上限（T-2.1）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        const b1 = await t.api.branches.create({ name: '新竹旗艦店' });
        expect(b1.managerStaffIds).toContain('st-owner');
        const b2 = await t.api.branches.create({ name: '高雄夢時代店' });
        expect(b2.active).toBe(true);
        // pro 上限 5：第 6 家擋下
        await expect(t.api.branches.create({ name: '第六家' })).rejects.toMatchObject({ code: 'SUBSCRIPTION_LIMIT_REACHED' });
    });

    it('績效口徑：逾期排行 = 應收明細加總（T-4.10 驗收）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        const q = { from: '2020-01-01', to: '2030-01-01' };
        const perf = await t.api.performance.byBranch(q);
        const receivables = await t.api.finance.receivables();
        for (const p of perf) {
            const expected = receivables.items.filter((i) => i.branchId === p.branchId && i.overdueDays > 0).reduce((s, i) => s + i.amount, 0);
            expect(p.arOverdue, p.branchName).toBe(expected);
        }
        // 西屯是逾期最多的問題分店（demo 劇本）
        const sorted = [...perf].sort((a, b) => b.arOverdue - a.arOverdue);
        expect(sorted[0].branchId).toBe(BR.xitun);
    });
});
