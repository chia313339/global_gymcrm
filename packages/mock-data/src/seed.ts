import {
    splitInstallments,
    SYSTEM_ROLES,
    type Booking,
    type Branch,
    type Contract,
    type ContractTemplate,
    type CourseType,
    type CustomFieldDef,
    type Exercise,
    type FileAsset,
    type HealthRecord,
    type Installment,
    type LedgerCategory,
    type LedgerEntry,
    type Notification,
    type OptionSet,
    type Org,
    type Role,
    type RoleAssignment,
    type RoomResource,
    type ShareGrant,
    type SignatureRecord,
    type Staff,
    type Student,
    type Subscription,
    type TrainingRecord,
    type TrainingItem,
    type WeekHours,
} from '@gymcrm/schemas';
import { SYSTEM_EXERCISES, exerciseNameI18n } from './exercises';
import { STUDENT_NAMES, STUDENT_TAGS } from './names';
import { Rng } from './prng';

export const SEED_VERSION = 2;
export const ORG_ID = 'org-powerfit';
export const DEMO_PASSWORD = 'demo1234';
export const DEMO_OTP = '123456';

export const BR = { xinyi: 'br-xinyi', daan: 'br-daan', xitun: 'br-xitun' } as const;
export const STAFF_IDS = {
    owner: 'st-owner',
    mgrXinyi: 'st-mgr-xinyi',
    mgrDaan: 'st-mgr-daan',
    mgrXitun: 'st-mgr-xitun',
    alex: 'st-coach-alex',
    bella: 'st-coach-bella',
    chris: 'st-coach-chris',
    dora: 'st-coach-dora',
    evan: 'st-coach-evan',
    fiona: 'st-coach-fiona',
    amy: 'st-desk-amy',
    ben: 'st-desk-ben',
} as const;
export const MIA_ID = 'stu-mia';
export const MIA_CONTRACT_ID = 'con-mia';

/** CRM 登入頁一鍵登入用（docs/06 §7） */
export const DEMO_ACCOUNTS = [
    { role: 'owner', name: '陳大衛', email: 'owner@powerfit.demo' },
    { role: 'branch_manager', name: '林信義', email: 'manager.xinyi@powerfit.demo' },
    { role: 'coach', name: '張艾力', email: 'coach.alex@powerfit.demo' },
    { role: 'front_desk', name: '吳小敏', email: 'desk.amy@powerfit.demo' },
] as const;
export const HUB_DEMO_ACCOUNTS = [
    { name: '林小美', email: 'mia@student.demo', note: 'student' },
    { name: '小美媽媽', email: 'mom@family.demo', note: 'viewer' },
] as const;

const COACH_COLORS = ['#4361ee', '#805dca', '#00ab55', '#e2a03f', '#e7515a', '#2196f3', '#00bcd4', '#3b3f5c'];

const WEEK_STD: WeekHours = {
    mon: [{ open: '07:00', close: '22:00' }],
    tue: [{ open: '07:00', close: '22:00' }],
    wed: [{ open: '07:00', close: '22:00' }],
    thu: [{ open: '07:00', close: '22:00' }],
    fri: [{ open: '07:00', close: '22:00' }],
    sat: [{ open: '09:00', close: '18:00' }],
    sun: [{ open: '09:00', close: '18:00' }],
};
const WEEK_SPLIT: WeekHours = {
    ...WEEK_STD,
    mon: [
        { open: '09:00', close: '12:00' },
        { open: '13:00', close: '21:00' },
    ],
};

export function buildSeed(baseDate: Date = new Date()): Record<string, unknown[]> {
    const rng = new Rng(42);
    const base = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate()); // 今日 00:00（本地）

    const pad = (n: number) => String(n).padStart(2, '0');
    const day = (offset: number) => {
        const d = new Date(base);
        d.setDate(d.getDate() + offset);
        return d;
    };
    const dstr = (offset: number) => {
        const d = day(offset);
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    };
    const at = (offset: number, hour: number, min = 0) => {
        const d = day(offset);
        d.setHours(hour, min, 0, 0);
        return d.toISOString();
    };
    const createdBase = at(-180, 9);
    const meta = (id: string, createdAt = createdBase) => ({ id, orgId: ORG_ID, createdAt, updatedAt: createdAt, createdBy: STAFF_IDS.owner });

    // ---------------- org / subscription ----------------
    const org: Org = {
        ...meta(ORG_ID),
        name: '沛力體能 PowerFit Studio',
        timezone: 'Asia/Taipei',
        currency: 'TWD',
        defaultLocale: 'zh-TW',
        settings: { bookingCancelHours: 8, noShowDeduct: true, lowSessionThreshold: 3, contractExpiryAlertDays: 30, unsignedAlertHours: 24 },
    };
    const subscription: Subscription = {
        ...meta('sub-powerfit'),
        plan: 'pro',
        status: 'active',
        validUntil: dstr(300),
        limits: { branches: 5, staff: 50, students: 500 },
    };

    // ---------------- branches / rooms ----------------
    const branches: Branch[] = [
        { ...meta(BR.xinyi), name: '台北信義店', code: 'XY', managerStaffIds: [STAFF_IDS.mgrXinyi], phone: '02-2720-1234', address: '台北市信義區松智路 88 號 2F', businessHours: WEEK_STD, active: true, custom: {} },
        { ...meta(BR.daan), name: '台北大安店', code: 'DA', managerStaffIds: [STAFF_IDS.mgrDaan], phone: '02-2701-5678', address: '台北市大安區敦化南路二段 66 號 B1', businessHours: WEEK_STD, active: true, custom: {} },
        { ...meta(BR.xitun), name: '台中西屯店', code: 'XT', managerStaffIds: [STAFF_IDS.mgrXitun], phone: '04-2451-9876', address: '台中市西屯區台灣大道三段 251 號 3F', businessHours: WEEK_SPLIT, active: true, custom: {} },
    ];
    const rooms: RoomResource[] = [
        { ...meta('room-xy-1'), branchId: BR.xinyi, name: '重訓區 A', capacity: 6, color: '#4361ee', active: true },
        { ...meta('room-xy-2'), branchId: BR.xinyi, name: '一對一教室 1', capacity: 2, color: '#00ab55', active: true },
        { ...meta('room-xy-3'), branchId: BR.xinyi, name: '團課教室', capacity: 12, color: '#e2a03f', active: true },
        { ...meta('room-da-1'), branchId: BR.daan, name: '重訓區', capacity: 8, color: '#4361ee', active: true },
        { ...meta('room-da-2'), branchId: BR.daan, name: '一對一教室', capacity: 2, color: '#00ab55', active: true },
        { ...meta('room-xt-1'), branchId: BR.xitun, name: '主訓練區', capacity: 10, color: '#4361ee', active: true },
        { ...meta('room-xt-2'), branchId: BR.xitun, name: '伸展室', capacity: 4, color: '#2196f3', active: true },
    ];

    // ---------------- roles / staff / assignments ----------------
    const ROLE_NAMES: Record<string, string> = { owner: '負責人', branch_manager: '店長', coach: '教練', front_desk: '櫃檯' };
    const roles: Role[] = SYSTEM_ROLES.map((r) => ({
        ...meta(`role-${r.key}`),
        key: r.key,
        name: ROLE_NAMES[r.key] ?? r.key,
        system: true,
        editable: r.editable,
        scopeLevel: r.scopeLevel,
        permissions: r.permissions,
    }));

    const mkStaff = (id: string, name: string, email: string, colorIdx: number, coachProfile?: Staff['coachProfile']): Staff => ({
        ...meta(id),
        name,
        email,
        phone: `09${rng.int(10, 88)}-${rng.int(100, 999)}-${rng.int(100, 999)}`,
        status: 'active',
        calendarColor: COACH_COLORS[colorIdx % COACH_COLORS.length],
        coachProfile,
        custom: {},
    });

    const coachProfile = (bio: string, specialties: string[], certs: { name: string; issuer: string; year: number }[], photos: string[], published = true): Staff['coachProfile'] => ({
        bio,
        specialties,
        certifications: certs,
        experienceYears: rng.int(3, 12),
        photoAssetIds: photos,
        socialLinks: { instagram: 'powerfit.coach' },
        published,
    });

    const staff: Staff[] = [
        mkStaff(STAFF_IDS.owner, '陳大衛', 'owner@powerfit.demo', 6, coachProfile('沛力體能創辦人，專注肌力與體能訓練 15 年。', ['重量訓練', '運動表現'], [{ name: 'CSCS 肌力與體能訓練專家', issuer: 'NSCA', year: 2015 }], [], false)),
        mkStaff(STAFF_IDS.mgrXinyi, '林信義', 'manager.xinyi@powerfit.demo', 7, coachProfile('信義店店長，擅長體態雕塑與飲食規劃。', ['體態雕塑', '減脂'], [{ name: 'ACE-CPT 私人教練認證', issuer: 'ACE', year: 2018 }], ['ph-mgr-xinyi-1'], true)),
        mkStaff(STAFF_IDS.mgrDaan, '黃大安', 'manager.daan@powerfit.demo', 3),
        mkStaff(STAFF_IDS.mgrXitun, '吳西屯', 'manager.xitun@powerfit.demo', 4),
        mkStaff(STAFF_IDS.alex, '張艾力', 'coach.alex@powerfit.demo', 0, coachProfile('前國手體能教練，相信訓練是最好的投資。專長最大肌力與爆發力，帶你安全突破 PR。', ['重量訓練', '增肌', '運動表現'], [{ name: 'CSCS 肌力與體能訓練專家', issuer: 'NSCA', year: 2017 }, { name: 'SFMA 功能性動作評估', issuer: 'FMS', year: 2019 }], ['ph-alex-1', 'ph-alex-2', 'ph-alex-3', 'ph-alex-4'], true)),
        mkStaff(STAFF_IDS.bella, '林貝拉', 'coach.bella@powerfit.demo', 1, coachProfile('孕婦與產後訓練專家，溫柔而堅定。', ['孕婦訓練', '體態雕塑', '減脂'], [{ name: 'ACE-CPT', issuer: 'ACE', year: 2019 }, { name: '孕產婦運動指導員', issuer: 'FIT', year: 2021 }], ['ph-bella-1', 'ph-bella-2', 'ph-bella-3'], true)),
        mkStaff(STAFF_IDS.chris, '陳老克', 'coach.chris@powerfit.demo', 2, coachProfile('銀髮族肌力訓練推廣者。', ['銀髮訓練', '健康維持'], [{ name: 'NASM-CPT', issuer: 'NASM', year: 2016 }], ['ph-chris-1'], true)),
        mkStaff(STAFF_IDS.dora, '王朵拉', 'coach.dora@powerfit.demo', 3, coachProfile('運動傷害防護出身，訓練與復健並重。', ['運動傷害防護', '復健訓練'], [{ name: '運動傷害防護員', issuer: '體育署', year: 2018 }], ['ph-dora-1', 'ph-dora-2'], true)),
        mkStaff(STAFF_IDS.evan, '李艾文', 'coach.evan@powerfit.demo', 4, coachProfile('拳擊體能與 HIIT 專長，課堂節奏明快。', ['HIIT', '減脂', '拳擊體能'], [{ name: 'ACE-CPT', issuer: 'ACE', year: 2020 }], ['ph-evan-1', 'ph-evan-2'], true)),
        mkStaff(STAFF_IDS.fiona, '周菲歐', 'coach.fiona@powerfit.demo', 5, coachProfile('瑜珈與伸展放鬆，找回身體的彈性。', ['伸展放鬆', '體態雕塑'], [{ name: 'RYT-200 瑜珈師資', issuer: 'Yoga Alliance', year: 2019 }], ['ph-fiona-1'], true)),
        mkStaff(STAFF_IDS.amy, '吳小敏', 'desk.amy@powerfit.demo', 6),
        mkStaff(STAFF_IDS.ben, '蔡小班', 'desk.ben@powerfit.demo', 7),
    ];

    const asg = (id: string, staffId: string, roleKey: string, branchId?: string): RoleAssignment => ({
        ...meta(id),
        staffId,
        roleKey,
        scope: branchId ? 'branch' : 'org',
        branchId,
    });
    const roleAssignments: RoleAssignment[] = [
        asg('ra-owner', STAFF_IDS.owner, 'owner'),
        asg('ra-owner-coach', STAFF_IDS.owner, 'coach', BR.xinyi), // 老闆也兼教練（多重身分示範）
        asg('ra-mgr-xy', STAFF_IDS.mgrXinyi, 'branch_manager', BR.xinyi),
        asg('ra-mgr-xy-coach', STAFF_IDS.mgrXinyi, 'coach', BR.xinyi), // 店長兼教練
        asg('ra-mgr-da', STAFF_IDS.mgrDaan, 'branch_manager', BR.daan),
        asg('ra-mgr-xt', STAFF_IDS.mgrXitun, 'branch_manager', BR.xitun),
        asg('ra-alex-xy', STAFF_IDS.alex, 'coach', BR.xinyi),
        asg('ra-alex-da', STAFF_IDS.alex, 'coach', BR.daan), // 跨店教練
        asg('ra-bella', STAFF_IDS.bella, 'coach', BR.xinyi),
        asg('ra-chris', STAFF_IDS.chris, 'coach', BR.daan),
        asg('ra-dora', STAFF_IDS.dora, 'coach', BR.xitun),
        asg('ra-evan', STAFF_IDS.evan, 'coach', BR.xitun),
        asg('ra-fiona', STAFF_IDS.fiona, 'coach', BR.daan),
        asg('ra-amy', STAFF_IDS.amy, 'front_desk', BR.xinyi),
        asg('ra-ben', STAFF_IDS.ben, 'front_desk', BR.xitun),
    ];

    // ---------------- course types / templates / option sets / categories ----------------
    const courseTypes: CourseType[] = [
        { ...meta('ct-1on1'), name: '一對一私教', durationMin: 60, sessionCost: 1, color: '#4361ee', branchIds: [], active: true },
        { ...meta('ct-2on1'), name: '二對一私教', durationMin: 60, sessionCost: 1, color: '#805dca', branchIds: [], active: true },
        { ...meta('ct-group'), name: '團體課', durationMin: 60, sessionCost: 1, color: '#00ab55', branchIds: [], active: true },
        { ...meta('ct-stretch'), name: '伸展放鬆', durationMin: 30, sessionCost: 1, color: '#2196f3', branchIds: [], active: true },
        { ...meta('ct-trial'), name: '體驗課', durationMin: 60, sessionCost: 0, color: '#e2a03f', branchIds: [], active: true },
    ];
    const contractTemplates: ContractTemplate[] = [
        {
            ...meta('tpl-standard'),
            name: '私教標準合約',
            courseTypeIds: ['ct-1on1', 'ct-2on1', 'ct-stretch'],
            fieldRequirements: [
                { fieldKey: 'coachId', visible: true, required: true },
                { fieldKey: 'endDate', visible: true, required: true },
                { fieldKey: 'custom.referral_source', visible: true, required: false },
            ],
            defaultInstallments: 3,
            termsText: '<p>一、本合約課程效期以合約載明之起訖日為準。</p><p>二、學員因故無法上課，應於課程開始前 8 小時取消，逾時視同使用。</p><p>三、剩餘堂數不得轉讓他人，退費依主管機關定型化契約規範辦理。</p>',
            active: true,
        },
        {
            ...meta('tpl-group'),
            name: '團體課方案',
            courseTypeIds: ['ct-group'],
            fieldRequirements: [
                { fieldKey: 'coachId', visible: true, required: false },
                { fieldKey: 'endDate', visible: true, required: true },
            ],
            defaultInstallments: 1,
            termsText: '<p>一、團體課採預約制，額滿為止。</p><p>二、開課前 8 小時可免費取消。</p>',
            active: true,
        },
    ];
    const optionSets: OptionSet[] = [
        {
            ...meta('opt-payment'),
            key: 'payment_methods',
            name: '付款方式',
            system: true,
            values: [
                { value: 'cash', label: '現金', order: 0, active: true },
                { value: 'transfer', label: '轉帳', order: 1, active: true },
                { value: 'card', label: '刷卡', order: 2, active: true },
                { value: 'ecpay', label: '綠界線上', order: 3, active: true },
                { value: 'other', label: '其他', order: 4, active: true },
            ],
        },
        {
            ...meta('opt-goals'),
            key: 'student_goals',
            name: '健身目標',
            system: true,
            values: ['增肌', '減脂', '體態雕塑', '運動表現', '復健', '健康維持'].map((label, i) => ({ value: `goal-${i}`, label, order: i, active: true })),
        },
        {
            ...meta('opt-referral'),
            key: 'referral_sources',
            name: '轉介來源',
            system: false,
            values: ['朋友介紹', 'Instagram', '官方網站', '路過門市', '企業合作'].map((label, i) => ({ value: `ref-${i}`, label, order: i, active: true })),
        },
        {
            ...meta('opt-specialties'),
            key: 'coach_specialties',
            name: '教練專長',
            system: true,
            values: ['重量訓練', '增肌', '減脂', '體態雕塑', '運動表現', '孕婦訓練', '銀髮訓練', '復健訓練', '運動傷害防護', 'HIIT', '拳擊體能', '伸展放鬆', '健康維持'].map(
                (label, i) => ({ value: `sp-${i}`, label, order: i, active: true }),
            ),
        },
    ];
    const ledgerCategories: LedgerCategory[] = [
        { ...meta('cat-in-course'), name: '課程收款', kind: 'income', system: true, active: true },
        { ...meta('cat-in-trial'), name: '體驗收款', kind: 'income', system: false, active: true },
        { ...meta('cat-in-goods'), name: '商品販售', kind: 'income', system: false, active: true },
        { ...meta('cat-in-other'), name: '其他收入', kind: 'income', system: true, active: true },
        { ...meta('cat-ex-rent'), name: '房租', kind: 'expense', system: false, active: true },
        { ...meta('cat-ex-util'), name: '水電瓦斯', kind: 'expense', system: false, active: true },
        { ...meta('cat-ex-salary'), name: '薪資', kind: 'expense', system: false, active: true },
        { ...meta('cat-ex-equip'), name: '器材設備', kind: 'expense', system: false, active: true },
        { ...meta('cat-ex-mkt'), name: '行銷廣告', kind: 'expense', system: false, active: true },
        { ...meta('cat-ex-misc'), name: '雜支', kind: 'expense', system: true, active: true },
    ];

    // 固定欄位鏡像（admin/fields 顯示用）＋ 1 個預建自訂欄位
    const sysField = (id: string, entity: CustomFieldDef['entity'], key: string, label: string, type: CustomFieldDef['type'], order: number, required = true): CustomFieldDef => ({
        ...meta(id),
        entity,
        key,
        label,
        type,
        required,
        order,
        active: true,
        system: true,
    });
    const customFieldDefs: CustomFieldDef[] = [
        sysField('cfd-stu-name', 'student', 'name', '姓名', 'text', 0),
        sysField('cfd-stu-email', 'student', 'email', 'Email', 'text', 1),
        sysField('cfd-stu-phone', 'student', 'phone', '電話', 'text', 2, false),
        sysField('cfd-stu-branch', 'student', 'primaryBranchId', '主分店', 'select', 3),
        sysField('cfd-stu-status', 'student', 'status', '狀態', 'select', 4),
        sysField('cfd-stf-name', 'staff', 'name', '姓名', 'text', 0),
        sysField('cfd-stf-email', 'staff', 'email', 'Email', 'text', 1),
        sysField('cfd-stf-status', 'staff', 'status', '狀態', 'select', 2),
        sysField('cfd-con-student', 'contract', 'studentId', '學生', 'select', 0),
        sysField('cfd-con-course', 'contract', 'courseTypeId', '課程類型', 'select', 1),
        sysField('cfd-con-sessions', 'contract', 'totalSessions', '堂數', 'number', 2),
        sysField('cfd-con-price', 'contract', 'price', '金額', 'number', 3),
        sysField('cfd-con-start', 'contract', 'startDate', '開始日', 'date', 4),
        {
            ...meta('cfd-stu-referral'),
            entity: 'student',
            key: 'referral_source',
            label: '轉介來源',
            type: 'select',
            optionSetId: 'opt-referral',
            required: false,
            order: 10,
            active: true,
            system: false,
        },
    ];

    // ---------------- exercises ----------------
    const exercises: Exercise[] = SYSTEM_EXERCISES.map((e, i) => ({
        ...meta(`ex-${e.key}`),
        name: e.names[0],
        nameI18n: exerciseNameI18n(e.names),
        category: e.category,
        muscleGroups: e.muscles,
        equipment: e.equipment,
        system: true,
        active: true,
    }));

    // ---------------- students ----------------
    const BRANCH_COACHES: Record<string, string[]> = {
        [BR.xinyi]: [STAFF_IDS.alex, STAFF_IDS.bella, STAFF_IDS.mgrXinyi],
        [BR.daan]: [STAFF_IDS.alex, STAFF_IDS.chris, STAFF_IDS.fiona],
        [BR.xitun]: [STAFF_IDS.dora, STAFF_IDS.evan],
    };
    const GOAL_LABELS = ['增肌', '減脂', '體態雕塑', '運動表現', '復健', '健康維持'];

    const students: Student[] = [];
    const mkStudent = (id: string, name: string, i: number, branchId: string, status: Student['status'], coachId: string): Student => ({
        ...meta(id, at(-rng.int(30, 170), 10)),
        name,
        email: `student${String(i + 1).padStart(2, '0')}@student.demo`,
        phone: `09${rng.int(10, 88)}-${rng.int(100, 999)}-${rng.int(100, 999)}`,
        gender: rng.chance(0.55) ? 'female' : 'male',
        birthday: `${rng.int(1975, 2004)}-${pad(rng.int(1, 12))}-${pad(rng.int(1, 28))}`,
        primaryBranchId: branchId,
        status,
        tags: rng.chance(0.4) ? [rng.pick(STUDENT_TAGS)] : [],
        coachIds: [coachId],
        healthProfile: {
            goals: rng.shuffle(GOAL_LABELS).slice(0, rng.int(1, 2)),
            injuries: rng.chance(0.2) ? [{ part: rng.pick(['下背', '膝蓋', '肩膀', '手腕']), description: '舊傷，訓練時注意角度與負重', since: dstr(-rng.int(200, 900)) }] : [],
            conditions: [],
            emergencyContact: { name: '', phone: '', relation: '' },
            trainingNotes: '',
        },
        hubStatus: rng.chance(0.6) ? 'activated' : 'not_invited',
        note: '',
        archived: false,
        custom: rng.chance(0.7) ? { referral_source: rng.pick(['ref-0', 'ref-1', 'ref-2', 'ref-3', 'ref-4']) } : {},
    });

    // 分店配置：信義 18（含 mia）、大安 15、西屯 11 → 共 44 + mia = 45
    const plan: { branch: string; count: number }[] = [
        { branch: BR.xinyi, count: 17 },
        { branch: BR.daan, count: 15 },
        { branch: BR.xitun, count: 12 },
    ];
    let nameIdx = 0;
    const STATUS_POOL: Student['status'][] = ['active', 'active', 'active', 'active', 'active', 'active', 'active', 'trial', 'paused', 'churned'];
    for (const p of plan) {
        for (let k = 0; k < p.count; k++) {
            const name = STUDENT_NAMES[nameIdx];
            const status = STATUS_POOL[rng.int(0, STATUS_POOL.length - 1)];
            const coach = rng.pick(BRANCH_COACHES[p.branch]);
            students.push(mkStudent(`stu-${String(nameIdx + 1).padStart(2, '0')}`, name, nameIdx, p.branch, status, coach));
            nameIdx++;
        }
    }
    // 聚光燈學生：林小美（docs/00 §5；HUB demo 主角）
    const mia: Student = {
        ...meta(MIA_ID, at(-95, 10)),
        name: '林小美',
        email: 'mia@student.demo',
        phone: '0912-345-678',
        gender: 'female',
        birthday: '1996-04-12',
        primaryBranchId: BR.xinyi,
        status: 'active',
        tags: ['VIP'],
        coachIds: [STAFF_IDS.alex, STAFF_IDS.fiona],
        healthProfile: {
            goals: ['減脂', '體態雕塑'],
            injuries: [{ part: '右膝', description: '大學排球舊傷，深蹲避免過度前推', since: dstr(-1500) }],
            conditions: [],
            emergencyContact: { name: '林媽媽', phone: '0933-111-222', relation: '母親' },
            trainingNotes: '對高衝擊跳躍動作較敏感，安排替代動作。',
        },
        hubStatus: 'activated',
        note: '目標今年底體脂 22%，回饋積極。',
        archived: false,
        custom: { referral_source: 'ref-1' },
    };
    students.push(mia);

    // ---------------- health records ----------------
    const healthRecords: HealthRecord[] = [];
    // mia：6 個月體態進步曲線
    const miaWeights = [54.0, 53.4, 52.8, 52.3, 51.8, 51.2];
    const miaFat = [28.0, 27.2, 26.4, 25.6, 25.0, 24.5];
    miaWeights.forEach((w, i) => {
        healthRecords.push({
            ...meta(`hr-mia-${i}`, at(-150 + i * 30, 11)),
            studentId: MIA_ID,
            date: dstr(-150 + i * 30),
            heightCm: 160,
            weightKg: w,
            bodyFatPct: miaFat[i],
            muscleKg: Math.round((w * (0.72 - miaFat[i] / 100) + 4) * 10) / 10,
            note: i === 5 ? '進步顯著，維持節奏' : '',
            measuredBy: STAFF_IDS.alex,
        });
    });
    for (const s of rng.shuffle(students).slice(0, 15)) {
        if (s.id === MIA_ID) continue;
        const n = rng.int(1, 3);
        for (let i = 0; i < n; i++) {
            const w = rng.int(48, 92);
            healthRecords.push({
                ...meta(`hr-${s.id}-${i}`),
                studentId: s.id,
                date: dstr(-rng.int(5, 120)),
                heightCm: rng.int(152, 186),
                weightKg: w,
                bodyFatPct: rng.int(14, 33),
                note: '',
                measuredBy: s.coachIds[0],
            });
        }
    }

    // ---------------- contracts / installments ----------------
    const contracts: Contract[] = [];
    const installments: Installment[] = [];
    let contractSeq = 0;
    const UNIT_PRICE: Record<string, number> = { 'ct-1on1': 1800, 'ct-2on1': 1200, 'ct-group': 600, 'ct-stretch': 1000, 'ct-trial': 500 };
    const OVERDUE_RATE: Record<string, number> = { [BR.xinyi]: 0.08, [BR.daan]: 0.12, [BR.xitun]: 0.38 }; // 西屯是「問題分店」

    const mkContract = (student: Student, opts: { courseTypeId?: string; total?: number; startOffset?: number; status?: Contract['status']; coachId?: string; id?: string; installmentsCount?: number }) => {
        contractSeq++;
        const courseTypeId = opts.courseTypeId ?? (rng.chance(0.72) ? 'ct-1on1' : rng.pick(['ct-2on1', 'ct-group', 'ct-stretch']));
        const total = opts.total ?? rng.pick([10, 20, 30]);
        const startOffset = opts.startOffset ?? -rng.int(15, 150);
        const price = UNIT_PRICE[courseTypeId] * total;
        const discount = rng.chance(0.25) ? Math.round(price * 0.05) : 0;
        const instCount = opts.installmentsCount ?? (price - discount >= 30000 ? rng.pick([2, 3]) : rng.pick([1, 2]));
        const id = opts.id ?? `con-${String(contractSeq).padStart(3, '0')}`;
        const c: Contract = {
            ...meta(id, at(startOffset, 14)),
            no: `C-${day(startOffset).getFullYear()}${String(contractSeq).padStart(4, '0')}`,
            templateId: courseTypeId === 'ct-group' ? 'tpl-group' : 'tpl-standard',
            studentId: student.id,
            branchId: student.primaryBranchId,
            courseTypeId,
            coachId: opts.coachId ?? student.coachIds[0],
            totalSessions: total,
            bonusSessions: rng.chance(0.15) ? 2 : 0,
            usedSessions: 0, // 由 bookings 回填
            price,
            discount,
            signedAt: at(startOffset, 14),
            startDate: dstr(startOffset),
            endDate: dstr(startOffset + 365),
            status: opts.status ?? 'active',
            statusHistory: [{ from: 'draft', to: 'active', at: at(startOffset, 14), by: STAFF_IDS.amy }],
            fileAssetIds: id === MIA_CONTRACT_ID ? ['doc-mia-1'] : [],
            note: '',
            custom: {},
        };
        contracts.push(c);
        const amounts = splitInstallments(price - discount, instCount);
        amounts.forEach((amount, i) => {
            const due = i === 0 ? c.startDate : dstrFromDate(addMonthsDate(day(startOffset), i));
            const overdueRoll = rng.float();
            const isPast = due < dstr(0);
            const overdue = isPast && overdueRoll < OVERDUE_RATE[c.branchId];
            const paid = isPast && !overdue;
            installments.push({
                ...meta(`ins-${id}-${i + 1}`, c.createdAt),
                contractId: id,
                seq: i + 1,
                dueDate: due,
                amount,
                status: paid ? 'paid' : 'pending',
                paidAt: paid ? `${due}T10:30:00.000Z` : undefined,
                note: '',
            });
        });
        return c;
    };
    const addMonthsDate = (d: Date, months: number) => {
        const nd = new Date(d);
        const dayN = nd.getDate();
        nd.setMonth(nd.getMonth() + months);
        if (nd.getDate() !== dayN) nd.setDate(0);
        return nd;
    };
    const dstrFromDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    // mia 的合約（固定錨點：20 堂、3 期 12000、2 期已付、第 3 期未到期）
    const miaContract = mkContract(mia, { id: MIA_CONTRACT_ID, courseTypeId: 'ct-1on1', total: 20, startOffset: -90, coachId: STAFF_IDS.alex, installmentsCount: 3 });
    miaContract.price = 36000;
    miaContract.discount = 0;
    miaContract.bonusSessions = 0;
    // 重建 mia 分期為固定內容
    for (let i = installments.length - 1; i >= 0; i--) if (installments[i].contractId === MIA_CONTRACT_ID) installments.splice(i, 1);
    [0, 1, 2].forEach((i) => {
        const due = i === 0 ? dstr(-90) : dstrFromDate(addMonthsDate(day(-90), i));
        const paid = i < 2;
        installments.push({
            ...meta(`ins-${MIA_CONTRACT_ID}-${i + 1}`, miaContract.createdAt),
            contractId: MIA_CONTRACT_ID,
            seq: i + 1,
            dueDate: i === 2 ? dstr(7) : due, // 第 3 期 7 天後到期（demo 收款劇情備用）
            amount: 12000,
            status: paid ? 'paid' : 'pending',
            paidAt: paid ? `${due}T10:30:00.000Z` : undefined,
            note: '',
        });
    });

    for (const s of students) {
        if (s.id === MIA_ID) continue;
        if (s.status === 'trial') {
            mkContract(s, { courseTypeId: 'ct-trial', total: 1, installmentsCount: 1, startOffset: -rng.int(1, 20) });
            continue;
        }
        if (s.status === 'churned') {
            const c = mkContract(s, { status: 'completed', startOffset: -rng.int(150, 300) });
            c.usedSessions = c.totalSessions + c.bonusSessions;
            continue;
        }
        mkContract(s, {});
        if (rng.chance(0.18)) {
            const old = mkContract(s, { status: 'completed', startOffset: -rng.int(200, 330), total: 10 });
            old.usedSessions = old.totalSessions + old.bonusSessions;
        }
    }

    // ---------------- bookings ----------------
    const bookings: Booking[] = [];
    const trainingRecords: TrainingRecord[] = [];
    const signatures: SignatureRecord[] = [];
    const files: FileAsset[] = [];
    const slotTaken = new Set<string>();
    let bookingSeq = 0;

    const takeSlot = (coachId: string, offset: number, hourWanted: number): number | null => {
        for (let h = hourWanted; h < hourWanted + 12; h++) {
            const hour = 9 + ((h - 9) % 12); // 9..20
            const key = `${coachId}|${offset}|${hour}`;
            if (!slotTaken.has(key)) {
                slotTaken.add(key);
                return hour;
            }
        }
        return null;
    };

    const pushBooking = (b: Omit<Booking, 'id' | 'orgId' | 'createdAt' | 'updatedAt' | 'createdBy' | 'note' | 'deducted' | 'deductedSessions'> & { id?: string }): Booking => {
        bookingSeq++;
        const id = b.id ?? `bk-${String(bookingSeq).padStart(4, '0')}`;
        const row: Booking = { ...meta(id, b.startAt), note: '', deducted: false, deductedSessions: 0, ...b, id };
        bookings.push(row);
        return row;
    };

    const PROGRAMS: { name: string; items: { ex: string; type: 'strength' | 'cardio'; base: number }[] }[] = [
        { name: 'lower', items: [{ ex: 'ex-back-squat', type: 'strength', base: 40 }, { ex: 'ex-rdl', type: 'strength', base: 35 }, { ex: 'ex-leg-press', type: 'strength', base: 80 }, { ex: 'ex-plank', type: 'strength', base: 0 }] },
        { name: 'upper-push', items: [{ ex: 'ex-bench-press', type: 'strength', base: 30 }, { ex: 'ex-db-shoulder-press', type: 'strength', base: 10 }, { ex: 'ex-tricep-pushdown', type: 'strength', base: 15 }, { ex: 'ex-treadmill', type: 'cardio', base: 0 }] },
        { name: 'upper-pull', items: [{ ex: 'ex-lat-pulldown', type: 'strength', base: 35 }, { ex: 'ex-seated-row', type: 'strength', base: 30 }, { ex: 'ex-bicep-curl', type: 'strength', base: 8 }, { ex: 'ex-foam-rolling', type: 'cardio', base: 0 }] },
        { name: 'fullbody', items: [{ ex: 'ex-deadlift', type: 'strength', base: 50 }, { ex: 'ex-goblet-squat', type: 'strength', base: 16 }, { ex: 'ex-kb-swing', type: 'strength', base: 12 }, { ex: 'ex-rowing-machine', type: 'cardio', base: 0 }] },
    ];

    const mkTrainingRecord = (booking: Booking, sessionIdx: number, opts?: { feedback?: boolean }): TrainingRecord => {
        const program = PROGRAMS[sessionIdx % PROGRAMS.length];
        const items: TrainingItem[] = program.items.map((it, order) => {
            if (it.type === 'cardio') {
                return { exerciseId: it.ex, order, type: 'cardio', sets: [], cardio: { durationMin: rng.int(10, 20), distanceKm: it.ex === 'ex-treadmill' ? rng.int(15, 32) / 10 : undefined } };
            }
            const progression = it.base === 0 ? 0 : it.base + Math.floor(sessionIdx / 2) * 2.5;
            const sets = Array.from({ length: it.ex === 'ex-plank' ? 3 : rng.pick([3, 4, 5]) }, (_, si) => ({
                setNo: si + 1,
                reps: it.ex === 'ex-plank' ? 1 : rng.pick([5, 8, 10, 12]),
                weightKg: progression,
                rpe: rng.chance(0.5) ? rng.int(6, 9) : undefined,
            }));
            return { exerciseId: it.ex, order, type: 'strength' as const, sets };
        });
        const rec: TrainingRecord = {
            ...meta(`tr-${booking.id}`, booking.endAt),
            bookingId: booking.id,
            studentId: booking.studentIds[0],
            coachId: booking.coachId,
            date: booking.startAt.slice(0, 10),
            items,
            coachNote: rng.chance(0.6) ? rng.pick(['動作品質穩定，下次微增重量。', '核心穩定度進步明顯。', '今天狀態稍疲勞，降低容量維持強度。', '深蹲深度到位，繼續保持。']) : '',
            internalNote: rng.chance(0.2) ? '考慮下期合約談續約方案' : '',
            draft: false,
            studentFeedback:
                (opts?.feedback ?? rng.chance(0.7))
                    ? { rating: rng.pick([4, 4, 5, 5, 3]), comment: rng.pick(['練完超有感！', '教練講解很清楚', '今天有點累但很充實', '']), soreness: rng.int(2, 4), submittedAt: booking.endAt }
                    : undefined,
        };
        trainingRecords.push(rec);
        return rec;
    };

    const mkSignature = (booking: Booking, hoursAfter: number) => {
        const assetId = `sigimg-${booking.id}`;
        files.push({ ...meta(assetId, booking.endAt), kind: 'signature', name: `${booking.id}.png`, mime: 'image/png', size: 24000, storageRef: `builtin://signature/${booking.id}` });
        const signedAt = new Date(new Date(booking.endAt).getTime() + hoursAfter * 3600000).toISOString();
        const sig: SignatureRecord = { ...meta(`sig-${booking.id}`, signedAt), bookingId: booking.id, studentId: booking.studentIds[0], imageAssetId: assetId, signedAt, device: 'iPhone Safari', hash: `sha256-demo-${booking.id}` };
        signatures.push(sig);
        booking.signatureId = sig.id;
    };

    // 每份 active 合約：過去完課（週節奏）＋ 未來排課
    const activeContracts = contracts.filter((c) => c.status === 'active');
    for (const c of activeContracts) {
        const student = students.find((s) => s.id === c.studentId)!;
        const ct = courseTypes.find((x) => x.id === c.courseTypeId)!;
        const isMia = c.id === MIA_CONTRACT_ID;
        const capacity = c.totalSessions + c.bonusSessions;
        const targetUsed = isMia ? 12 : Math.min(capacity - rng.int(1, 5), Math.max(1, Math.round(capacity * rng.float() * 0.7)));
        const preferHour = rng.int(9, 19);
        // 過去完課：每 3–4 天一堂往回排
        let offset = isMia ? -2 : -rng.int(1, 4);
        let made = 0;
        let sessionIdx = 0;
        const past: Booking[] = [];
        while (made < targetUsed && offset > -140) {
            const hour = takeSlot(c.coachId!, offset, isMia ? 14 : preferHour);
            if (hour !== null) {
                const b = pushBooking({
                    branchId: c.branchId,
                    coachId: c.coachId!,
                    studentIds: [c.studentId],
                    contractId: c.id,
                    courseTypeId: c.courseTypeId,
                    roomResourceId: undefined,
                    startAt: at(offset, hour),
                    endAt: at(offset, hour, ct.durationMin),
                    status: 'completed',
                    completedAt: at(offset, hour, ct.durationMin),
                });
                b.deducted = true;
                b.deductedSessions = ct.sessionCost;
                past.push(b);
                made++;
                sessionIdx++;
            }
            offset -= isMia ? 5 : rng.int(3, 5);
        }
        // 訓練紀錄與簽名
        past.forEach((b, i) => {
            const reverseIdx = past.length - 1 - i; // past[0] 最新
            if (isMia || rng.chance(0.85)) {
                const rec = mkTrainingRecord(b, reverseIdx, { feedback: isMia ? i >= 2 : undefined });
                b.trainingRecordId = rec.id;
            }
            const recent = new Date(b.endAt) > day(-3);
            const unsigned = isMia ? i < 2 : recent && rng.chance(0.5);
            if (!unsigned) mkSignature(b, rng.int(1, 20));
        });
        // no-show：非 mia 合約 8% 追加一筆（扣堂）
        if (!isMia && rng.chance(0.08) && targetUsed + 1 < capacity) {
            const hour = takeSlot(c.coachId!, -rng.int(5, 30), preferHour);
            if (hour !== null) {
                const off = -rng.int(5, 30);
                const b = pushBooking({
                    branchId: c.branchId,
                    coachId: c.coachId!,
                    studentIds: [c.studentId],
                    contractId: c.id,
                    courseTypeId: c.courseTypeId,
                    startAt: at(off, hour),
                    endAt: at(off, hour, ct.durationMin),
                    status: 'no_show',
                });
                b.deducted = true;
                b.deductedSessions = ct.sessionCost;
            }
        }
        // 未來排課：剩餘>0 → 1–3 堂（mia 固定 +3 天 14:00 與 +10 天）
        const futureCount = isMia ? 2 : rng.int(1, 3);
        for (let f = 0; f < futureCount; f++) {
            const off = isMia ? (f === 0 ? 3 : 10) : rng.int(1, 14);
            const hour = takeSlot(c.coachId!, off, isMia ? 14 : preferHour);
            if (hour === null) continue;
            pushBooking({
                branchId: c.branchId,
                coachId: c.coachId!,
                studentIds: [c.studentId],
                contractId: c.id,
                courseTypeId: c.courseTypeId,
                startAt: at(off, isMia ? 14 : hour),
                endAt: at(off, isMia ? 14 : hour, ct.durationMin),
                status: 'scheduled',
            });
        }
        // 取消示例
        if (rng.chance(0.15)) {
            const off = -rng.int(2, 20);
            const hour = takeSlot(c.coachId!, off, preferHour);
            if (hour !== null) {
                pushBooking({
                    branchId: c.branchId,
                    coachId: c.coachId!,
                    studentIds: [c.studentId],
                    contractId: c.id,
                    courseTypeId: c.courseTypeId,
                    startAt: at(off, hour),
                    endAt: at(off, hour, ct.durationMin),
                    status: 'cancelled',
                    cancelledAt: at(off - 1, 18),
                    cancelReason: rng.pick(['臨時加班', '身體不適', '家庭因素']),
                });
            }
        }
    }

    // Demo 用「已上課、待完課」的排定課：時間設在載入前 90 分鐘，presenter 可即時按「完課」→扣堂→HUB 出現待簽（docs/12 第二幕 step 8）。
    // 排定（未扣堂）故不影響 usedSessions；時間在過去所以不計入 mia 的 future 錨點。
    {
        const demoStart = new Date(baseDate.getTime() - 90 * 60000);
        const demoEnd = new Date(demoStart.getTime() + 60 * 60000);
        pushBooking({
            id: 'bk-demo-complete',
            branchId: BR.xinyi,
            coachId: STAFF_IDS.alex,
            studentIds: [MIA_ID],
            contractId: MIA_CONTRACT_ID,
            courseTypeId: 'ct-1on1',
            startAt: demoStart.toISOString(),
            endAt: demoEnd.toISOString(),
            status: 'scheduled',
        });
    }

    // 依 bookings 回填 usedSessions（G6 不變量）
    for (const c of contracts) {
        if (c.status === 'completed') continue; // 已固定為滿
        c.usedSessions = bookings
            .filter((b) => b.contractId === c.id && b.deducted)
            .reduce((sum, b) => sum + b.deductedSessions, 0);
    }

    // ---------------- 檔案（教練照片 / mia 合約文件） ----------------
    for (const s of staff) {
        for (const ph of s.coachProfile?.photoAssetIds ?? []) {
            files.push({ ...meta(ph), kind: 'profile_photo', name: `${ph}.jpg`, mime: 'image/jpeg', size: 180000, storageRef: `builtin://photo/${ph}` });
        }
    }
    files.push({ ...meta('doc-mia-1'), kind: 'contract_doc', name: '合約掃描_林小美.pdf', mime: 'application/pdf', size: 1200000, storageRef: 'builtin://doc/doc-mia-1' });

    // ---------------- ledger ----------------
    const ledgerEntries: LedgerEntry[] = [];
    const monthSeq = new Map<string, number>();
    const pushLedger = (e: Omit<LedgerEntry, 'id' | 'orgId' | 'createdAt' | 'updatedAt' | 'createdBy' | 'no' | 'status'> & { status?: LedgerEntry['status'] }) => {
        const ym = e.date.slice(0, 7).replace('-', '');
        const seq = (monthSeq.get(ym) ?? 0) + 1;
        monthSeq.set(ym, seq);
        const row: LedgerEntry = {
            ...meta(`led-${ym}-${seq}`, `${e.date}T10:00:00.000Z`),
            no: `L-${ym}${String(seq).padStart(3, '0')}`,
            status: 'normal',
            ...e,
        };
        ledgerEntries.push(row);
        return row;
    };

    // 已付分期 → 收款流水帳（自動關聯）
    for (const ins of installments) {
        if (ins.status !== 'paid' || !ins.paidAt) continue;
        const c = contracts.find((x) => x.id === ins.contractId)!;
        const entry = pushLedger({
            branchId: c.branchId,
            date: ins.paidAt.slice(0, 10),
            kind: 'income',
            categoryId: 'cat-in-course',
            amount: ins.amount,
            paymentMethod: rng.pick(['cash', 'transfer', 'card', 'card']),
            studentId: c.studentId,
            contractId: c.id,
            installmentId: ins.id,
            note: `${c.no} 第 ${ins.seq} 期`,
            refNo: '',
        });
        ins.ledgerEntryId = entry.id;
    }
    // 每分店每月固定支出＋零星收入（近 3 個月）
    const RENT: Record<string, number> = { [BR.xinyi]: 120000, [BR.daan]: 90000, [BR.xitun]: 60000 };
    const SALARY: Record<string, number> = { [BR.xinyi]: 150000, [BR.daan]: 120000, [BR.xitun]: 80000 };
    for (let m = 2; m >= 0; m--) {
        const first = new Date(base.getFullYear(), base.getMonth() - m, 1);
        const inMonthOffset = (d: number) => Math.round((new Date(first.getFullYear(), first.getMonth(), d).getTime() - base.getTime()) / 86400000);
        for (const br of branches) {
            const mk = (d: number, kind: 'income' | 'expense', categoryId: string, amount: number, note: string) => {
                const off = inMonthOffset(d);
                if (off > 0) return;
                pushLedger({ branchId: br.id, date: dstr(off), kind, categoryId, amount, paymentMethod: kind === 'expense' ? 'transfer' : rng.pick(['cash', 'card']), note, refNo: '' });
            };
            mk(1, 'expense', 'cat-ex-rent', RENT[br.id], `${first.getMonth() + 1} 月房租`);
            mk(5, 'expense', 'cat-ex-salary', SALARY[br.id], `${first.getMonth() + 1} 月薪資`);
            mk(rng.int(8, 12), 'expense', 'cat-ex-util', rng.int(8, 15) * 1000, '水電瓦斯');
            if (rng.chance(0.5)) mk(rng.int(10, 25), 'expense', 'cat-ex-equip', rng.int(5, 40) * 1000, rng.pick(['啞鈴組補充', '跑步機保養', '槓片添購']));
            if (rng.chance(0.4)) mk(rng.int(5, 20), 'expense', 'cat-ex-mkt', rng.int(5, 20) * 1000, rng.pick(['IG 廣告投放', '開幕活動物料']));
            const walkIns = rng.int(4, 9);
            for (let w = 0; w < walkIns; w++) {
                mk(rng.int(1, 28), 'income', rng.pick(['cat-in-trial', 'cat-in-goods']), rng.pick([500, 800, 1200, 1500, 2400]), rng.pick(['體驗課收款', '乳清蛋白', '運動毛巾', '健身手套']));
            }
        }
    }

    // ---------------- share grants / notifications ----------------
    const shareGrants: ShareGrant[] = [
        { ...meta('sg-mia-mom', at(-20, 9)), ownerStudentId: MIA_ID, granteeEmail: 'mom@family.demo', scopes: ['training', 'contracts'], status: 'active', respondedAt: at(-19, 9) },
    ];
    const notifications: Notification[] = [
        { ...meta('ntf-1', at(-1, 8)), userType: 'staff', userId: STAFF_IDS.owner, type: 'unsigned_session', title: '3 堂完課超過 24 小時未簽到', body: '點擊查看未簽到清單', link: '/booking/list?filters[signed]=no' },
        { ...meta('ntf-2', at(-1, 8)), userType: 'staff', userId: STAFF_IDS.owner, type: 'installment_overdue', title: '本週新增逾期應收', body: '台中西屯店逾期金額最高', link: '/finance/receivables' },
        { ...meta('ntf-3', at(-2, 9)), userType: 'staff', userId: STAFF_IDS.mgrXinyi, type: 'contract_expiring', title: '2 份合約將於 30 天內到期', body: '', link: '/contracts?filters[expiring]=30' },
    ];

    return {
        orgs: [org],
        subscriptions: [subscription],
        branches,
        rooms,
        staff,
        roles,
        roleAssignments,
        students,
        healthRecords,
        courseTypes,
        contractTemplates,
        contracts,
        installments,
        bookings,
        exercises,
        trainingRecords,
        signatures,
        ledgerEntries,
        ledgerCategories,
        customFieldDefs,
        optionSets,
        shareGrants,
        notifications,
        files,
    };
}
