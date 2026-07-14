/** 權限目錄（docs/06 §2，凍結命名）。矩陣編輯器由此生成，不得手寫清單。 */
export const PERMISSION_CATALOG = {
    booking: ['view', 'manage', 'complete'],
    students: ['view', 'manage', 'export'],
    contracts: ['view', 'manage', 'void'],
    training: ['view', 'manage'],
    branches: ['view', 'manage'],
    staff: ['view', 'manage'],
    finance: ['view', 'manage', 'void'],
    performance: ['view_own', 'view_branch', 'view_org'],
    admin: ['access', 'roles'],
} as const;

export type PermissionModule = keyof typeof PERMISSION_CATALOG;
export type PermissionKey = {
    [M in PermissionModule]: `${M}.${(typeof PERMISSION_CATALOG)[M][number]}`;
}[PermissionModule];

export const ALL_PERMISSIONS: PermissionKey[] = Object.entries(PERMISSION_CATALOG).flatMap(([m, actions]) =>
    actions.map((a) => `${m}.${a}` as PermissionKey),
);

/** 資料可視範圍層級：org 全企業 / branch 被指派分店 / own 僅自己相關 */
export type ScopeLevel = 'org' | 'branch' | 'own';
export const SCOPE_RANK: Record<ScopeLevel, number> = { own: 0, branch: 1, org: 2 };

/** 系統預設角色（docs/06 §4；seed 依此建立，owner 不可編輯） */
export const SYSTEM_ROLES: {
    key: string;
    permissions: PermissionKey[];
    scopeLevel: ScopeLevel;
    editable: boolean;
}[] = [
    { key: 'owner', permissions: ALL_PERMISSIONS, scopeLevel: 'org', editable: false },
    {
        key: 'branch_manager',
        scopeLevel: 'branch',
        editable: true,
        permissions: [
            'booking.view',
            'booking.manage',
            'booking.complete',
            'students.view',
            'students.manage',
            'students.export',
            'contracts.view',
            'contracts.manage',
            'training.view',
            'branches.view',
            'staff.view',
            'finance.view',
            'finance.manage',
            'performance.view_branch',
        ],
    },
    {
        key: 'coach',
        scopeLevel: 'own',
        editable: true,
        permissions: ['booking.view', 'booking.complete', 'students.view', 'contracts.view', 'training.view', 'training.manage', 'performance.view_own'],
    },
    {
        key: 'front_desk',
        scopeLevel: 'branch',
        editable: true,
        permissions: ['booking.view', 'booking.manage', 'students.view', 'students.manage', 'contracts.view', 'contracts.manage', 'finance.view', 'finance.manage'],
    },
];

export interface EffectiveAccess {
    permissions: Set<PermissionKey>;
    /** 每個權限的最大可視層級與分店集合 */
    scopeOf: (perm: PermissionKey) => { level: ScopeLevel; branchIds: 'all' | string[] } | null;
}

export interface RoleLike {
    key: string;
    permissions: PermissionKey[];
    scopeLevel: ScopeLevel;
}
export interface AssignmentLike {
    roleKey: string;
    scope: 'org' | 'branch';
    branchId?: string;
}

/** 多重身分的有效權限聯集（useCan 與 mock provider 共用同一實作，docs/06 §5） */
export function computeAccess(roles: RoleLike[], assignments: AssignmentLike[]): EffectiveAccess {
    const byKey = new Map(roles.map((r) => [r.key, r]));
    const permissions = new Set<PermissionKey>();
    // perm -> { level, branchIds }
    const scopes = new Map<PermissionKey, { level: ScopeLevel; branchIds: 'all' | Set<string> }>();

    for (const a of assignments) {
        const role = byKey.get(a.roleKey);
        if (!role) continue;
        // 指派範圍為 org 時提升到 org；branch 指派則以角色本身的 scopeLevel 為上限
        const level: ScopeLevel = a.scope === 'org' ? 'org' : role.scopeLevel === 'org' ? 'branch' : role.scopeLevel;
        for (const p of role.permissions) {
            permissions.add(p);
            const cur = scopes.get(p);
            const branchIds: 'all' | Set<string> = level === 'org' ? 'all' : new Set(a.branchId ? [a.branchId] : []);
            if (!cur) {
                scopes.set(p, { level, branchIds });
            } else {
                const bestLevel = SCOPE_RANK[level] > SCOPE_RANK[cur.level] ? level : cur.level;
                let merged: 'all' | Set<string>;
                if (cur.branchIds === 'all' || branchIds === 'all') merged = 'all';
                else merged = new Set([...cur.branchIds, ...branchIds]);
                scopes.set(p, { level: bestLevel, branchIds: merged });
            }
        }
    }

    return {
        permissions,
        scopeOf: (perm) => {
            const s = scopes.get(perm);
            if (!s) return null;
            return { level: s.level, branchIds: s.branchIds === 'all' ? 'all' : [...s.branchIds] };
        },
    };
}
