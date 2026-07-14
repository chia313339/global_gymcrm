import { describe, expect, it } from 'vitest';
import {
    ALL_PERMISSIONS,
    agingBucketOf,
    bmiOf,
    computeAccess,
    remainingSessions,
    splitInstallments,
    SYSTEM_ROLES,
    type RoleLike,
} from '../src/index';

describe('permissions.computeAccess', () => {
    const roles: RoleLike[] = SYSTEM_ROLES.map((r) => ({ key: r.key, permissions: r.permissions, scopeLevel: r.scopeLevel }));

    it('owner org 指派 → 全權限、全分店', () => {
        const acc = computeAccess(roles, [{ roleKey: 'owner', scope: 'org' }]);
        expect(acc.permissions.size).toBe(ALL_PERMISSIONS.length);
        expect(acc.scopeOf('finance.void')).toEqual({ level: 'org', branchIds: 'all' });
    });

    it('教練＋櫃檯雙身分 → 權限聯集（docs/06 §3）', () => {
        const acc = computeAccess(roles, [
            { roleKey: 'coach', scope: 'branch', branchId: 'b1' },
            { roleKey: 'front_desk', scope: 'branch', branchId: 'b1' },
        ]);
        expect(acc.permissions.has('training.manage')).toBe(true); // 教練
        expect(acc.permissions.has('booking.manage')).toBe(true); // 櫃檯
        expect(acc.permissions.has('finance.void')).toBe(false); // 都沒有
        // 櫃檯的 branch 層級應蓋過教練的 own 層級
        expect(acc.scopeOf('booking.view')).toEqual({ level: 'branch', branchIds: ['b1'] });
    });

    it('跨分店多指派 → 分店集合合併', () => {
        const acc = computeAccess(roles, [
            { roleKey: 'branch_manager', scope: 'branch', branchId: 'b1' },
            { roleKey: 'branch_manager', scope: 'branch', branchId: 'b2' },
        ]);
        expect(acc.scopeOf('students.manage')?.branchIds).toEqual(['b1', 'b2']);
    });

    it('無指派 → 無權限', () => {
        const acc = computeAccess(roles, []);
        expect(acc.permissions.size).toBe(0);
        expect(acc.scopeOf('booking.view')).toBeNull();
    });
});

describe('contracts', () => {
    it('分期試算：尾差進最後一期（T-3.4 驗收案例）', () => {
        expect(splitInstallments(30000, 3)).toEqual([10000, 10000, 10000]);
        expect(splitInstallments(10000, 3)).toEqual([3333, 3333, 3334]);
        expect(splitInstallments(100, 1)).toEqual([100]);
    });

    it('剩餘堂數 = 總堂＋贈堂－已用', () => {
        expect(remainingSessions({ totalSessions: 20, bonusSessions: 2, usedSessions: 12 })).toBe(10);
    });
});

describe('finance.agingBucketOf', () => {
    const today = '2026-07-14';
    it('分桶邊界正確', () => {
        expect(agingBucketOf('2026-07-14', today)).toBe('not_due');
        expect(agingBucketOf('2026-07-20', today)).toBe('not_due');
        expect(agingBucketOf('2026-07-13', today)).toBe('d1_30');
        expect(agingBucketOf('2026-06-14', today)).toBe('d1_30');
        expect(agingBucketOf('2026-06-13', today)).toBe('d31_60');
        expect(agingBucketOf('2026-04-15', today)).toBe('d61_90');
        expect(agingBucketOf('2026-01-01', today)).toBe('d90_plus');
    });
});

describe('people.bmiOf', () => {
    it('計算與缺值', () => {
        expect(bmiOf({ heightCm: 160, weightKg: 51.2 })).toBe(20);
        expect(bmiOf({ heightCm: undefined, weightKg: 50 })).toBeNull();
    });
});
