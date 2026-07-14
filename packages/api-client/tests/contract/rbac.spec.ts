import { describe, expect, it } from 'vitest';
import { BR, MIA_ID } from './deps';
import { createTestClient, EMAILS } from './helpers';

/** 權限與資料範圍契約（docs/06）：mock 與未來 API 必須同行為 */
describe('契約測試：RBAC 與資料範圍', () => {
    it('登入：錯誤密碼 UNAUTHORIZED；四種 demo 帳號可登入', async () => {
        const t = createTestClient();
        await expect(t.api.auth.login(EMAILS.owner, 'wrong')).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
        for (const email of [EMAILS.owner, EMAILS.manager, EMAILS.coach, EMAILS.desk]) {
            const s = await t.api.auth.login(email, 'demo1234');
            expect(s.permissions.length).toBeGreaterThan(0);
        }
    });

    it('分店可視範圍：owner 3 家、信義店長 1 家（docs/06 §3）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        expect((await t.api.branches.list()).data.length).toBe(3);
        await t.loginStaff(EMAILS.manager);
        const mine = (await t.api.branches.list()).data;
        expect(mine.length).toBe(1);
        expect(mine[0].id).toBe(BR.xinyi);
    });

    it('教練 own 範圍：只見自己學生；無財務權限（FORBIDDEN）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.coach);
        const students = (await t.api.students.list({ pageSize: 100 })).data;
        expect(students.length).toBeGreaterThan(0);
        expect(students.some((s) => s.id === MIA_ID)).toBe(true); // mia 是 alex 的學生
        // 不屬於自己的學生看不到（西屯店學生）
        expect(students.every((s) => s.coachIds.includes('st-coach-alex') || s.primaryBranchId !== BR.xitun)).toBe(true);
        await expect(t.api.finance.ledger()).rejects.toMatchObject({ code: 'FORBIDDEN' });
        await expect(t.api.performance.orgSummary({ from: '2026-01-01', to: '2026-12-31' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    });

    it('櫃檯：可收款、不可沖銷（docs/06 §4）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.desk);
        const receivables = await t.api.finance.receivables();
        expect(Array.isArray(receivables.items)).toBe(true);
        const anyEntry = (await t.api.finance.ledger({ pageSize: 1 })).data[0];
        await expect(t.api.finance.void(anyEntry.id, 'x')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    });

    it('身分變更立即生效：移除店長身分後失去財務（T-2.8）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        const mgr = (await t.api.staff.list({ search: 'manager.xinyi' })).data[0];
        // 改成只剩教練身分
        await t.api.staff.setAssignments(mgr.id, [{ roleKey: 'coach', scope: 'branch', branchId: BR.xinyi }]);
        await t.loginStaff(EMAILS.manager); // resume 重算權限
        await expect(t.api.finance.ledger()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    });

    it('最後一位 owner 不可移除/停用（LAST_OWNER）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        const owner = (await t.api.staff.list({ search: 'owner@' })).data[0];
        await expect(t.api.staff.setAssignments(owner.id, [{ roleKey: 'coach', scope: 'branch', branchId: BR.xinyi }])).rejects.toMatchObject({ code: 'LAST_OWNER' });
        await expect(t.api.staff.setStatus(owner.id, 'suspended')).rejects.toMatchObject({ code: 'LAST_OWNER' });
    });

    it('自訂角色：建立「會計」並指派後權限生效（T-2.9 驗收）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        await t.api.roles.save({ name: '會計', key: 'accountant', scopeLevel: 'org', permissions: ['finance.view', 'finance.manage', 'finance.void', 'performance.view_org'] });
        const desk = (await t.api.staff.list({ search: 'desk.amy' })).data[0];
        await t.api.staff.setAssignments(desk.id, [{ roleKey: 'accountant', scope: 'org' }]);
        await t.loginStaff(EMAILS.desk);
        const summary = await t.api.performance.orgSummary({ from: '2020-01-01', to: '2030-01-01' });
        expect(summary.revenue).toBeGreaterThan(0);
        // 但失去了原本櫃檯的排課權
        await expect(t.api.bookings.list()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    });

    it('HUB view-as：授權範圍內唯讀（docs/08-hub/04）', async () => {
        const t = createTestClient();
        await t.loginStudent(EMAILS.mom);
        const ctx = await t.api.hub.context();
        expect(ctx.availableViews.some((v) => v.studentId === MIA_ID)).toBe(true);
        t.viewAs(MIA_ID);
        const dash = await t.api.hub.dashboard();
        expect(dash.readonly).toBe(true);
        const contracts = await t.api.hub.myContracts(); // scope 含 contracts
        expect(contracts.length).toBeGreaterThan(0);
        // 未授權 health scope → profile 擋
        await expect(t.api.hub.profile()).rejects.toMatchObject({ code: 'FORBIDDEN' });
        // 唯讀：簽名/回饋/改資料全擋
        const sessions = await t.api.hub.sessions({ filter: 'unsigned' });
        await expect(t.api.hub.sign(sessions[0].id, 'data:image/png;base64,x', 'd')).rejects.toMatchObject({ code: 'FORBIDDEN' });
        await expect(t.api.hub.updateProfile({ phone: '0900' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    });

    it('撤銷授權即刻生效（檢視中被踢回）', async () => {
        const t = createTestClient();
        // mom 先登入（建立檢視者殼）並確認可 view-as
        await t.loginStudent(EMAILS.mom);
        t.viewAs(MIA_ID);
        expect((await t.api.hub.dashboard()).readonly).toBe(true);
        // mia 撤銷
        await t.loginStudent(EMAILS.mia);
        const grants = await t.api.hub.shareGrants();
        await t.api.hub.revokeShareGrant(grants[0].id);
        // mom 檢視中即刻失效
        await t.loginStudent(EMAILS.mom);
        t.viewAs(MIA_ID);
        await expect(t.api.hub.dashboard()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    });
});
