import {
    bookingSchema,
    branchSchema,
    contractSchema,
    contractTemplateSchema,
    courseTypeSchema,
    customFieldDefSchema,
    exerciseSchema,
    fileAssetSchema,
    healthRecordSchema,
    installmentSchema,
    ledgerCategorySchema,
    ledgerEntrySchema,
    notificationSchema,
    optionSetSchema,
    orgSchema,
    roleAssignmentSchema,
    roleSchema,
    roomResourceSchema,
    shareGrantSchema,
    signatureRecordSchema,
    staffSchema,
    studentSchema,
    subscriptionSchema,
    trainingRecordSchema,
    type Booking,
    type Contract,
    type Installment,
} from '@gymcrm/schemas';
import { describe, expect, it } from 'vitest';
import { buildSeed, DEMO_ACCOUNTS, MIA_CONTRACT_ID, MIA_ID } from '../src/index';

const BASE = new Date('2026-07-14T00:00:00');
const seed = buildSeed(BASE);

const SCHEMA_MAP = {
    orgs: orgSchema,
    subscriptions: subscriptionSchema,
    branches: branchSchema,
    rooms: roomResourceSchema,
    staff: staffSchema,
    roles: roleSchema,
    roleAssignments: roleAssignmentSchema,
    students: studentSchema,
    healthRecords: healthRecordSchema,
    courseTypes: courseTypeSchema,
    contractTemplates: contractTemplateSchema,
    contracts: contractSchema,
    installments: installmentSchema,
    bookings: bookingSchema,
    exercises: exerciseSchema,
    trainingRecords: trainingRecordSchema,
    signatures: signatureRecordSchema,
    ledgerEntries: ledgerEntrySchema,
    ledgerCategories: ledgerCategorySchema,
    customFieldDefs: customFieldDefSchema,
    optionSets: optionSetSchema,
    shareGrants: shareGrantSchema,
    notifications: notificationSchema,
    files: fileAssetSchema,
} as const;

describe('seed 不變量（G6）', () => {
    it('可重現：同 baseDate 兩次生成 deep-equal', () => {
        expect(buildSeed(BASE)).toEqual(buildSeed(BASE));
    });

    it('全量通過 zod 驗證', () => {
        for (const [name, schema] of Object.entries(SCHEMA_MAP)) {
            const rows = seed[name] as unknown[];
            expect(rows, `${name} 應存在`).toBeDefined();
            rows.forEach((row, i) => {
                const r = schema.safeParse(row);
                if (!r.success) {
                    throw new Error(`${name}[${i}] zod 失敗: ${JSON.stringify(r.error.issues[0])}`);
                }
            });
        }
    });

    it('Σ分期 = price - discount（每份合約）', () => {
        const contracts = seed.contracts as Contract[];
        const installments = seed.installments as Installment[];
        for (const c of contracts) {
            const sum = installments.filter((i) => i.contractId === c.id).reduce((s, i) => s + i.amount, 0);
            expect(sum, `${c.no} 分期加總`).toBe(c.price - c.discount);
        }
    });

    it('usedSessions = Σ已扣堂 bookings；不超過總堂數', () => {
        const contracts = seed.contracts as Contract[];
        const bookings = seed.bookings as Booking[];
        for (const c of contracts) {
            if (c.status === 'completed') {
                expect(c.usedSessions).toBe(c.totalSessions + c.bonusSessions);
                continue;
            }
            const sum = bookings.filter((b) => b.contractId === c.id && b.deducted).reduce((s, b) => s + b.deductedSessions, 0);
            expect(c.usedSessions, `${c.no}`).toBe(sum);
            expect(c.usedSessions).toBeLessThanOrEqual(c.totalSessions + c.bonusSessions);
        }
    });

    it('demo 帳號存在且每分店至少一位店長', () => {
        const staff = seed.staff as { email: string }[];
        for (const acc of DEMO_ACCOUNTS) {
            expect(staff.some((s) => s.email === acc.email), acc.email).toBe(true);
        }
        for (const b of seed.branches as { managerStaffIds: string[] }[]) {
            expect(b.managerStaffIds.length).toBeGreaterThan(0);
        }
        const students = seed.students as { email: string }[];
        expect(students.some((s) => s.email === 'mia@student.demo')).toBe(true);
    });

    it('completed 不在未來；簽名只掛在 completed 上', () => {
        const bookings = seed.bookings as Booking[];
        const now = BASE.getTime() + 86400000; // 給當日完課緩衝
        for (const b of bookings) {
            if (b.status === 'completed') expect(new Date(b.startAt).getTime(), b.id).toBeLessThan(now);
            if (b.signatureId) expect(b.status, `${b.id} 有簽名必須是 completed`).toBe('completed');
        }
    });

    it('mia 劇本錨點：剩 8 堂、2 筆待簽到、未來有課（docs/12 demo 腳本）', () => {
        const contracts = seed.contracts as Contract[];
        const bookings = seed.bookings as Booking[];
        const mia = contracts.find((c) => c.id === MIA_CONTRACT_ID)!;
        expect(mia.totalSessions).toBe(20);
        expect(mia.usedSessions).toBe(12);
        const miaBookings = bookings.filter((b) => b.studentIds.includes(MIA_ID));
        const unsigned = miaBookings.filter((b) => b.status === 'completed' && !b.signatureId);
        expect(unsigned.length).toBe(2);
        const future = miaBookings.filter((b) => b.status === 'scheduled' && new Date(b.startAt) > BASE);
        expect(future.length).toBeGreaterThanOrEqual(1);
    });

    it('同教練無時段重疊（衝突不變量）', () => {
        const bookings = (seed.bookings as Booking[]).filter((b) => b.status !== 'cancelled');
        const byCoach = new Map<string, Booking[]>();
        for (const b of bookings) {
            if (!byCoach.has(b.coachId)) byCoach.set(b.coachId, []);
            byCoach.get(b.coachId)!.push(b);
        }
        for (const [coach, list] of byCoach) {
            const sorted = [...list].sort((a, b) => a.startAt.localeCompare(b.startAt));
            for (let i = 1; i < sorted.length; i++) {
                expect(
                    sorted[i].startAt >= sorted[i - 1].endAt,
                    `${coach}: ${sorted[i - 1].id} 與 ${sorted[i].id} 重疊`,
                ).toBe(true);
            }
        }
    });

    it('量級合理：學生 45、合約 ≥50、近三月流水帳有收有支', () => {
        expect((seed.students as unknown[]).length).toBe(45);
        expect((seed.contracts as unknown[]).length).toBeGreaterThanOrEqual(50);
        const entries = seed.ledgerEntries as { kind: string }[];
        expect(entries.some((e) => e.kind === 'income')).toBe(true);
        expect(entries.some((e) => e.kind === 'expense')).toBe(true);
        expect(entries.length).toBeGreaterThan(100);
    });
});
