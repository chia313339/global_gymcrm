import { ApiError, MIA_CONTRACT_ID, MIA_ID } from './deps';
import { describe, expect, it } from 'vitest';
import { createTestClient, EMAILS } from './helpers';

/** 黃金路徑契約（docs/03 §5）：建學生→合約→排課→完課扣堂→簽名→回饋→收款→數字反映 */
describe('契約測試：核心業務閉環', () => {
    it('完整閉環走通且各環節數字一致', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.manager); // 店長視角：建檔→排課→完課（front_desk 成交但完課屬教練/店長）

        // ① 建學生
        const branchId = (await t.api.branches.list()).data[0].id;
        const student = await t.api.students.create({ name: '王小明', email: 'ming@student.demo', primaryBranchId: branchId });
        expect(student.status).toBe('trial');

        // ② 建合約（10 堂 30000、3 期）
        const courseTypes = await t.api.contracts.courseTypes();
        const ct = courseTypes.find((c) => c.name === '一對一私教')!;
        const today = new Date().toISOString().slice(0, 10);
        const contract = await t.api.contracts.create({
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
        expect(contract.status).toBe('active');
        expect(contract.remainingSessions).toBe(10);

        // ③ 排課（過去時間以便完課）＋ 完課 → 扣堂
        const start = new Date(Date.now() - 2 * 3600000).toISOString();
        const end = new Date(Date.now() - 1 * 3600000).toISOString();
        const [booking] = await t.api.bookings.create({
            branchId,
            coachId: 'st-coach-alex',
            studentIds: [student.id],
            contractId: contract.id,
            courseTypeId: ct.id,
            startAt: start,
            endAt: end,
        });
        const completed = await t.api.bookings.complete(booking.id);
        expect(completed.status).toBe('completed');
        const after = await t.api.contracts.get(contract.id);
        expect(after.usedSessions).toBe(1);
        expect(after.remainingSessions).toBe(9);

        // ④ 教練寫訓練紀錄
        await t.loginStaff(EMAILS.coach);
        const exercises = await t.api.training.exercises();
        const squat = exercises.find((e) => e.name === '槓鈴深蹲')!;
        const record = await t.api.training.save(booking.id, {
            items: [{ exerciseId: squat.id, order: 0, type: 'strength', sets: [{ setNo: 1, reps: 5, weightKg: 80 }] }],
            coachNote: '第一堂，姿勢建立',
        });
        expect(record.draft).toBe(false);

        // ⑤ 學生 HUB 簽名（舉證）＋ 回饋
        await t.loginStudent('ming@student.demo');
        const sig = await t.api.hub.sign(booking.id, 'data:image/png;base64,iVBORw0KGgo=', 'test-device');
        expect(sig.bookingId).toBe(booking.id);
        await expect(t.api.hub.sign(booking.id, 'data:image/png;base64,iVBORw0KGgo=', 'x')).rejects.toMatchObject({ code: 'ALREADY_SIGNED' });
        const fb = await t.api.hub.submitFeedback(booking.id, { rating: 5, comment: '超讚' });
        expect(fb.studentFeedback?.rating).toBe(5);

        // ⑥ CRM 三處可見簽名
        await t.loginStaff(EMAILS.owner);
        expect((await t.api.signatures.byStudent(student.id)).length).toBe(1);
        expect((await t.api.signatures.byContract(contract.id)).length).toBe(1);
        const bookingAfter = await t.api.bookings.get(booking.id);
        expect(bookingAfter.signed).toBe(true);

        // ⑦ 收款 → 應收消失、流水帳出現、原子關聯
        const ins = await t.api.contracts.installments(contract.id);
        const paid = await t.api.finance.payInstallment(ins[0].id, { paymentMethod: 'card' });
        expect(paid.installment.status).toBe('paid');
        expect(paid.entry.installmentId).toBe(ins[0].id);
        const receivables = await t.api.finance.receivables();
        expect(receivables.items.some((i) => i.id === ins[0].id)).toBe(false);

        // ⑧ 沖銷 → 分期回到 pending（金流事實回退）
        const voided = await t.api.finance.void(paid.entry.id, '測試沖銷');
        expect(voided.status).toBe('voided');
        const insAfter = await t.api.contracts.installments(contract.id);
        expect(insAfter.find((i) => i.id === ins[0].id)?.status).toBe('pending');
    });

    it('堂數耗盡：合約自動 completed、再排課被擋（docs/07-crm/05）', async () => {
        const t = createTestClient();
        await t.loginStaff(EMAILS.owner);
        const branchId = (await t.api.branches.list()).data[0].id;
        const ct = (await t.api.contracts.courseTypes()).find((c) => c.name === '一對一私教')!;
        const today = new Date().toISOString().slice(0, 10);
        const student = await t.api.students.create({ name: '測試耗盡', email: 'exhaust@student.demo', primaryBranchId: branchId });
        const contract = await t.api.contracts.create({
            studentId: student.id,
            branchId,
            courseTypeId: ct.id,
            coachId: 'st-coach-bella',
            totalSessions: 1,
            price: 1800,
            startDate: today,
            installments: [{ dueDate: today, amount: 1800 }],
        });
        const [b] = await t.api.bookings.create({
            branchId,
            coachId: 'st-coach-bella',
            studentIds: [student.id],
            contractId: contract.id,
            courseTypeId: ct.id,
            startAt: new Date(Date.now() - 7200000).toISOString(),
            endAt: new Date(Date.now() - 3600000).toISOString(),
        });
        await t.api.bookings.complete(b.id);
        const after = await t.api.contracts.get(contract.id);
        expect(after.status).toBe('completed');
        await expect(
            t.api.bookings.create({
                branchId,
                coachId: 'st-coach-bella',
                studentIds: [student.id],
                contractId: contract.id,
                courseTypeId: ct.id,
                startAt: new Date(Date.now() + 86400000).toISOString(),
                endAt: new Date(Date.now() + 90000000).toISOString(),
            }),
        ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' }); // contract not active
    });

    it('mia 劇本：HUB 首頁待簽 2 筆、簽名後歸零連動', async () => {
        const t = createTestClient();
        await t.loginStudent(EMAILS.mia);
        const dash = await t.api.hub.dashboard();
        expect(dash.unsigned.length).toBe(2);
        expect(dash.contracts.find((c) => c.id === MIA_CONTRACT_ID)?.remaining).toBe(8);
        expect(dash.nextSession).not.toBeNull();

        await t.api.hub.sign(dash.unsigned[0].id, 'data:image/png;base64,iVBORw0KGgo=', 'iPhone');
        const dash2 = await t.api.hub.dashboard();
        expect(dash2.unsigned.length).toBe(1);

        // CRM 端同步可見
        await t.loginStaff(EMAILS.owner);
        const sigs = await t.api.signatures.byStudent(MIA_ID);
        expect(sigs.length).toBeGreaterThan(0);
    });
});
