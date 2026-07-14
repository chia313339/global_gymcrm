import { ApiError, type PermissionKey, type Staff, type Student } from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { nowIso, uid } from '../util';

export interface StaffSession {
    kind: 'staff';
    staffId: string;
    orgId: string;
    name: string;
    email: string;
    permissions: PermissionKey[];
    roleKeys: string[];
    token: string;
}
export interface StudentSession {
    kind: 'student';
    studentId: string;
    orgId: string;
    name: string;
    email: string;
    token: string;
}

const DEMO_PASSWORD = 'demo1234';
const DEMO_OTP = '123456';

export function createAuthService(engine: MockEngine) {
    const staffSession = (staff: Staff): StaffSession => {
        const access = engine.accessOf(staff.id);
        const roleKeys = engine
            .all('roleAssignments')
            .filter((a) => a.staffId === staff.id)
            .map((a) => a.roleKey);
        return {
            kind: 'staff',
            staffId: staff.id,
            orgId: staff.orgId,
            name: staff.name,
            email: staff.email,
            permissions: [...access.permissions],
            roleKeys: [...new Set(roleKeys)],
            token: `demo-${uid()}`,
        };
    };

    return {
        /** CRM email+密碼登入（demo 密碼一律 demo1234；M7 → Identity Platform） */
        async login(email: string, password: string): Promise<StaffSession> {
            await engine.begin();
            const staff = engine.all('staff').find((s) => s.email.toLowerCase() === email.trim().toLowerCase());
            if (!staff || password !== DEMO_PASSWORD) {
                throw new ApiError('UNAUTHORIZED', 'invalid credentials', { password: ['INVALID_CREDENTIALS'] });
            }
            if (staff.status === 'suspended' || staff.status === 'left') {
                throw new ApiError('UNAUTHORIZED', 'account disabled', { email: ['ACCOUNT_DISABLED'] });
            }
            return staffSession(staff);
        },

        /** session 還原（重整後由 store 呼叫，順便刷新權限——角色被改時立即生效） */
        async resumeStaff(staffId: string): Promise<StaffSession> {
            await engine.ensureReady();
            const staff = engine.all('staff').find((s) => s.id === staffId);
            if (!staff || staff.status === 'suspended' || staff.status === 'left') throw new ApiError('UNAUTHORIZED');
            return staffSession(staff);
        },

        /** HUB OTP 第一步（demo：檢查學生存在即可；M7 → email link，ADR-006） */
        async otpRequest(email: string): Promise<{ challengeId: string }> {
            await engine.begin();
            const normalized = email.trim().toLowerCase();
            const student = engine.all('students').find((s) => s.email.toLowerCase() === normalized && !s.archived);
            const isViewer = engine.all('shareGrants').some((g) => g.granteeEmail.toLowerCase() === normalized && g.status !== 'revoked');
            if (!student && !isViewer) throw new ApiError('NOT_FOUND', 'student not found', { email: ['STUDENT_NOT_FOUND'] });
            return { challengeId: uid() };
        },

        /** HUB OTP 驗證（demo 驗證碼 123456）；純檢視者（被授權親友）也可登入 */
        async otpVerify(email: string, code: string): Promise<StudentSession> {
            await engine.begin();
            if (code !== DEMO_OTP) throw new ApiError('UNAUTHORIZED', 'invalid otp', { code: ['INVALID_OTP'] });
            const normalized = email.trim().toLowerCase();
            let student = engine.all('students').find((s) => s.email.toLowerCase() === normalized && !s.archived);
            if (!student) {
                const grant = engine.all('shareGrants').find((g) => g.granteeEmail.toLowerCase() === normalized && g.status !== 'revoked');
                if (!grant) throw new ApiError('NOT_FOUND', 'student not found', { email: ['STUDENT_NOT_FOUND'] });
                // 純檢視者：建立輕量學生殼（無合約，僅能 view-as）
                const now = nowIso();
                student = {
                    id: `viewer-${normalized.replace(/[^a-z0-9]/g, '-')}`,
                    orgId: grant.orgId,
                    createdAt: now,
                    updatedAt: now,
                    name: normalized.split('@')[0],
                    email: normalized,
                    primaryBranchId: engine.all('branches')[0]?.id ?? '',
                    status: 'active',
                    tags: [],
                    coachIds: [],
                    healthProfile: { goals: [], injuries: [], conditions: [], emergencyContact: { name: '', phone: '', relation: '' }, trainingNotes: '' },
                    hubStatus: 'activated',
                    note: '',
                    archived: false,
                    custom: {},
                } as Student;
                // 冪等：已存在就不重建
                if (!engine.all('students').some((s) => s.id === student!.id)) engine.save('students', student);
            } else {
                const grant = engine.all('shareGrants').find((g) => g.granteeEmail.toLowerCase() === normalized && g.status === 'pending');
                if (grant) {
                    // 首次登入自動接受授權（docs/08-hub/04 demo 簡化）
                    engine.save('shareGrants', { ...grant, status: 'active', respondedAt: nowIso(), updatedAt: nowIso() });
                }
                if (student.hubStatus !== 'activated') engine.save('students', { ...student, hubStatus: 'activated', updatedAt: nowIso() });
            }
            return { kind: 'student', studentId: student.id, orgId: student.orgId, name: student.name, email: student.email, token: `demo-${uid()}` };
        },

        async resumeStudent(studentId: string): Promise<StudentSession> {
            await engine.ensureReady();
            const s = engine.all('students').find((x) => x.id === studentId);
            if (!s) throw new ApiError('UNAUTHORIZED');
            return { kind: 'student', studentId: s.id, orgId: s.orgId, name: s.name, email: s.email, token: `demo-${uid()}` };
        },
    };
}
