import { buildSeed, SEED_VERSION } from '@gymcrm/mock-data';
import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApiClient, createHttpProvider, createRpcHandler, type Actor, type ApiProvider } from '../../src/index';

/**
 * 旗艦驗證（ADR-002）：同一套核心閉環邏輯，分別對
 *  (A) MockProvider（瀏覽器內）與 (B) 真實 HTTP 伺服器（apps/api 同款 RPC）
 * 跑「同一段測試」，結果一致 → 證明頁面切 mock→http 零改動。
 */

// 啟動一個真實 node http 伺服器包裝共用 RPC 處理器（等同 apps/api）
function startServer(): Promise<{ baseUrl: string; close: () => Promise<void> }> {
    const handler = createRpcHandler({ seedVersion: SEED_VERSION, buildSeed: () => buildSeed(new Date()), ephemeral: true });
    const server = http.createServer(async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        const ah = req.headers['x-demo-actor'];
        const actor = ah ? (JSON.parse(Array.isArray(ah) ? ah[0]! : ah) as Actor) : null;
        const result = await handler.handle(body, actor);
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result));
    });
    return new Promise((resolve) => {
        server.listen(0, () => {
            const port = (server.address() as { port: number }).port;
            resolve({ baseUrl: `http://localhost:${port}`, close: () => new Promise((r) => server.close(() => r())) });
        });
    });
}

// 對「任一 provider」跑同一段核心閉環，回傳關鍵數字供斷言
async function runCoreFlow(api: ApiProvider, setActor: (a: Actor | null) => void) {
    const login = await api.auth.login('manager.xinyi@powerfit.demo', 'demo1234');
    setActor({ type: 'staff', id: login.staffId });

    const branchId = (await api.branches.list()).data[0]!.id;
    const student = await api.students.create({ name: 'HTTP 王小明', email: `http-${Date.now()}@student.demo`, primaryBranchId: branchId });
    const ct = (await api.contracts.courseTypes()).find((c) => c.name === '一對一私教')!;
    const today = new Date().toISOString().slice(0, 10);
    const contract = await api.contracts.create({
        studentId: student.id,
        branchId,
        courseTypeId: ct.id,
        coachId: 'st-coach-alex',
        totalSessions: 10,
        price: 30000,
        startDate: today,
        installments: [
            { dueDate: today, amount: 10000 },
            { dueDate: today, amount: 10000 },
            { dueDate: today, amount: 10000 },
        ],
    });
    const [booking] = await api.bookings.create({
        branchId,
        coachId: 'st-coach-alex',
        studentIds: [student.id],
        contractId: contract.id,
        courseTypeId: ct.id,
        startAt: new Date(Date.now() - 2 * 3600000).toISOString(),
        endAt: new Date(Date.now() - 3600000).toISOString(),
    });
    await api.bookings.complete(booking!.id);
    const afterComplete = await api.contracts.get(contract.id);

    // 學生 HUB 簽名
    setActor({ type: 'student', id: student.id });
    const sig = await api.hub.sign(booking!.id, 'data:image/png;base64,iVBORw0KGgo=', 'dual-run');

    // 回櫃檯收款
    setActor({ type: 'staff', id: login.staffId });
    const ins = await api.contracts.installments(contract.id);
    const paid = await api.finance.payInstallment(ins[0]!.id, { paymentMethod: 'card' });

    return {
        usedAfterComplete: afterComplete.usedSessions,
        remaining: afterComplete.remainingSessions,
        signed: sig.bookingId === booking!.id,
        paidStatus: paid.installment.status,
        permissionsCount: login.permissions.length,
    };
}

describe('契約測試：mock 與 http 雙 provider 同結果（可延續性證明）', () => {
    let srv: { baseUrl: string; close: () => Promise<void> };
    beforeAll(async () => {
        srv = await startServer();
    });
    afterAll(async () => {
        await srv.close();
    });

    it('MockProvider 與 HttpProvider 跑核心閉環結果一致', async () => {
        // A) mock
        let mockActor: Actor | null = null;
        const mock = createApiClient({ mode: 'mock', ephemeral: true, seedVersion: SEED_VERSION, buildSeed: () => buildSeed(new Date()), getActor: () => mockActor });
        const mockResult = await runCoreFlow(mock, (a) => (mockActor = a));

        // B) http（真實伺服器）
        let httpActor: Actor | null = null;
        const httpApi = createHttpProvider({ baseUrl: srv.baseUrl, getActor: () => httpActor });
        const httpResult = await runCoreFlow(httpApi, (a) => (httpActor = a));

        // 兩者關鍵結果完全一致
        expect(httpResult).toEqual(mockResult);
        expect(mockResult.usedAfterComplete).toBe(1);
        expect(mockResult.remaining).toBe(9);
        expect(mockResult.signed).toBe(true);
        expect(mockResult.paidStatus).toBe('paid');
    });

    // HUB 學生端閉環（含 view-as 唯讀）對兩 provider 一致
    async function runHubFlow(api: ApiProvider, setActor: (a: Actor | null) => void) {
        // mia 本人：首頁待簽、剩餘堂數
        const mia = await api.auth.otpVerify('mia@student.demo', '123456');
        setActor({ type: 'student', id: mia.studentId });
        const dash = await api.hub.dashboard();

        // mom view-as mia：唯讀、可讀合約、不可讀健康、寫入被擋
        const mom = await api.auth.otpVerify('mom@family.demo', '123456');
        setActor({ type: 'student', id: mom.studentId, viewAsStudentId: mia.studentId });
        const viewDash = await api.hub.dashboard();
        const contracts = await api.hub.myContracts();
        let healthForbidden = false;
        try {
            await api.hub.profile();
        } catch (e) {
            healthForbidden = (e as { code?: string }).code === 'FORBIDDEN';
        }
        let writeForbidden = false;
        try {
            await api.hub.updateProfile({ phone: '0900000000' });
        } catch (e) {
            writeForbidden = (e as { code?: string }).code === 'FORBIDDEN';
        }
        return {
            miaUnsigned: dash.unsigned.length,
            miaReadonly: dash.readonly,
            viewReadonly: viewDash.readonly,
            viewName: viewDash.studentName,
            contractsVisible: contracts.length > 0,
            healthForbidden,
            writeForbidden,
        };
    }

    it('HUB 學生閉環＋view-as：mock 與 http 一致', async () => {
        let mockActor: Actor | null = null;
        const mock = createApiClient({ mode: 'mock', ephemeral: true, seedVersion: SEED_VERSION, buildSeed: () => buildSeed(new Date()), getActor: () => mockActor });
        const mockResult = await runHubFlow(mock, (a) => (mockActor = a));

        let httpActor: Actor | null = null;
        const httpApi = createHttpProvider({ baseUrl: srv.baseUrl, getActor: () => httpActor });
        const httpResult = await runHubFlow(httpApi, (a) => (httpActor = a));

        expect(httpResult).toEqual(mockResult);
        expect(mockResult.miaReadonly).toBe(false);
        expect(mockResult.viewReadonly).toBe(true); // view-as 唯讀
        expect(mockResult.viewName).toBe('林小美');
        expect(mockResult.healthForbidden).toBe(true); // mom 無 health scope
        expect(mockResult.writeForbidden).toBe(true); // 唯讀不可寫
    });

    it('HttpProvider 正確透傳 ApiError（權限/業務碼）', async () => {
        let actor: Actor | null = null;
        const httpApi = createHttpProvider({ baseUrl: srv.baseUrl, getActor: () => actor });
        // 教練無財務權限 → FORBIDDEN 應原樣透傳
        const s = await httpApi.auth.login('coach.alex@powerfit.demo', 'demo1234');
        actor = { type: 'staff', id: s.staffId };
        await expect(httpApi.finance.ledger()).rejects.toMatchObject({ code: 'FORBIDDEN' });
        // 錯誤密碼
        await expect(httpApi.auth.login('owner@powerfit.demo', 'wrong')).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    });
});
