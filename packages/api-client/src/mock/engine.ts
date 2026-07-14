import {
    ApiError,
    computeAccess,
    type Booking,
    type Branch,
    type Contract,
    type ContractTemplate,
    type CourseType,
    type CustomFieldDef,
    type EffectiveAccess,
    type Exercise,
    type FileAsset,
    type HealthRecord,
    type Installment,
    type LedgerCategory,
    type LedgerEntry,
    type Notification,
    type OptionSet,
    type Org,
    type PermissionKey,
    type Role,
    type RoleAssignment,
    type RoomResource,
    type ShareGrant,
    type SignatureRecord,
    type Staff,
    type Student,
    type Subscription,
    type TrainingRecord,
} from '@gymcrm/schemas';
import { MockDb } from './db';

/** 呼叫者身分（由 app session store 注入） */
export interface Actor {
    type: 'staff' | 'student';
    id: string;
    /** HUB view-as：以此學生視角唯讀檢視 */
    viewAsStudentId?: string;
}

export interface MockRuntimeOptions {
    getActor: () => Actor | null;
    /** 測試用：跳過延遲與 IndexedDB */
    ephemeral?: boolean;
}

export interface DemoControls {
    latencyMs: [number, number] | 0;
    failRate: number; // 0–1，錯誤注入
}

/** collection 名稱 → 型別對照（新增實體時同步擴充） */
export interface Collections {
    orgs: Org;
    subscriptions: Subscription;
    branches: Branch;
    rooms: RoomResource;
    staff: Staff;
    roles: Role;
    roleAssignments: RoleAssignment;
    students: Student;
    healthRecords: HealthRecord;
    courseTypes: CourseType;
    contractTemplates: ContractTemplate;
    contracts: Contract;
    installments: Installment;
    bookings: Booking;
    exercises: Exercise;
    trainingRecords: TrainingRecord;
    signatures: SignatureRecord;
    ledgerEntries: LedgerEntry;
    ledgerCategories: LedgerCategory;
    customFieldDefs: CustomFieldDef;
    optionSets: OptionSet;
    shareGrants: ShareGrant;
    notifications: Notification;
    files: FileAsset;
}
export type CollectionName = keyof Collections;

const DEMO_KEY = 'gymcrm.demo.controls';

export class MockEngine {
    db = new MockDb();
    private opts: MockRuntimeOptions;
    private ready: Promise<void> | null = null;
    private buildSeed: () => Record<string, unknown[]>;
    private seedVersion: number;

    constructor(opts: MockRuntimeOptions, seedVersion: number, buildSeed: () => Record<string, unknown[]>) {
        this.opts = opts;
        this.seedVersion = seedVersion;
        this.buildSeed = buildSeed;
    }

    /** 惰性初始化：首次呼叫任何 service 時載入/灌 seed */
    ensureReady(): Promise<void> {
        if (!this.ready) {
            this.ready = (async () => {
                if (this.opts.ephemeral) {
                    await this.db.loadAll(this.buildSeed() as Record<string, { id: string }[]>);
                    return;
                }
                const state = await this.db.init(this.seedVersion);
                if (state === 'fresh') await this.db.loadAll(this.buildSeed() as Record<string, { id: string }[]>);
            })();
        }
        return this.ready;
    }

    async reset(): Promise<void> {
        await this.db.wipe();
        await this.db.loadAll(this.buildSeed() as Record<string, { id: string }[]>);
    }

    // ---------- demo 控制（延遲/錯誤注入，DEMO_MODE 面板用） ----------
    controls(): DemoControls {
        if (typeof localStorage === 'undefined') return { latencyMs: 0, failRate: 0 };
        try {
            const raw = localStorage.getItem(DEMO_KEY);
            if (raw) return JSON.parse(raw) as DemoControls;
        } catch {
            /* ignore */
        }
        return { latencyMs: [150, 400], failRate: 0 };
    }

    setControls(c: DemoControls): void {
        if (typeof localStorage !== 'undefined') localStorage.setItem(DEMO_KEY, JSON.stringify(c));
    }

    /** 每個 service 方法入口：延遲 + 錯誤注入 + 初始化保證 */
    async begin(): Promise<void> {
        await this.ensureReady();
        if (this.opts.ephemeral) return;
        const { latencyMs, failRate } = this.controls();
        if (latencyMs !== 0) {
            const [min, max] = latencyMs;
            await new Promise((r) => setTimeout(r, min + Math.random() * (max - min)));
        }
        if (failRate > 0 && Math.random() < failRate) {
            throw new ApiError('INTERNAL_ERROR', 'Simulated failure (demo panel)');
        }
    }

    // ---------- collections ----------
    all<K extends CollectionName>(name: K): Collections[K][] {
        return this.db.list(name) as unknown as Collections[K][];
    }

    byId<K extends CollectionName>(name: K, id: string): Collections[K] {
        const row = this.all(name).find((r) => (r as { id: string }).id === id);
        if (!row) throw new ApiError('NOT_FOUND', `${name}/${id}`);
        return row;
    }

    save<K extends CollectionName>(name: K, row: Collections[K]): Collections[K] {
        this.db.save(name, row as unknown as { id: string });
        return row;
    }

    remove(name: CollectionName, id: string): void {
        this.db.remove(name, id);
    }

    // ---------- actor / RBAC（與 useCan 共用 computeAccess，docs/06 §5） ----------
    actor(): Actor {
        const a = this.opts.getActor();
        if (!a) throw new ApiError('UNAUTHORIZED');
        return a;
    }

    /** 未登入回 null（auth service 用） */
    maybeActor(): Actor | null {
        return this.opts.getActor();
    }

    currentStaff(): Staff {
        const a = this.actor();
        if (a.type !== 'staff') throw new ApiError('FORBIDDEN', 'staff only');
        return this.byId('staff', a.id);
    }

    currentStudent(): Student {
        const a = this.actor();
        if (a.type !== 'student') throw new ApiError('FORBIDDEN', 'student only');
        return this.byId('students', a.id);
    }

    accessOf(staffId: string): EffectiveAccess {
        const roles = this.all('roles');
        const assignments = this.all('roleAssignments').filter((x) => x.staffId === staffId);
        return computeAccess(
            roles.map((r) => ({ key: r.key, permissions: r.permissions as PermissionKey[], scopeLevel: r.scopeLevel })),
            assignments.map((a) => ({ roleKey: a.roleKey, scope: a.scope, branchId: a.branchId })),
        );
    }

    access(): EffectiveAccess {
        return this.accessOf(this.currentStaff().id);
    }

    assertCan(perm: PermissionKey): void {
        if (!this.access().permissions.has(perm)) throw new ApiError('FORBIDDEN', perm);
    }

    /**
     * 權限對應的可視分店：'all' | branchId[]；own 層級回 { own: staffId } 由 service 自行過濾。
     */
    visibility(perm: PermissionKey): { branches: 'all' | string[]; ownOnly: boolean; staffId: string } {
        const staff = this.currentStaff();
        const scope = this.access().scopeOf(perm);
        if (!scope) throw new ApiError('FORBIDDEN', perm);
        return { branches: scope.branchIds, ownOnly: scope.level === 'own', staffId: staff.id };
    }

    /** 依可視分店過濾（branchField 預設 branchId） */
    scopeByBranch<T extends object>(rows: T[], perm: PermissionKey, branchField = 'branchId'): T[] {
        const vis = this.visibility(perm);
        if (vis.branches === 'all') return rows;
        const set = new Set(vis.branches);
        return rows.filter((r) => set.has(String((r as Record<string, unknown>)[branchField])));
    }

    /**
     * 一般查詢用的「被指派分店」：與模組權限無關（櫃檯/教練也需要分店名稱下拉）。
     * org 範圍指派 → 'all'。
     */
    assignedBranches(): 'all' | string[] {
        const staff = this.currentStaff();
        const assignments = this.all('roleAssignments').filter((a) => a.staffId === staff.id);
        if (assignments.some((a) => a.scope === 'org')) return 'all';
        return [...new Set(assignments.map((a) => a.branchId).filter((x): x is string => !!x))];
    }

    org(): Org {
        const org = this.all('orgs')[0];
        if (!org) throw new ApiError('NOT_FOUND', 'org');
        return org;
    }
}
