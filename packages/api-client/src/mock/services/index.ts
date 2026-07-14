import type { MockEngine } from '../engine';
import { createAdminService } from './admin';
import { createAuthService } from './auth';
import { createBookingService } from './bookings';
import { createBranchService } from './branches';
import { createContractService } from './contracts';
import { createDashboardService } from './dashboard';
import { createFinanceService } from './finance';
import { createFileService } from './files';
import { createHubService } from './hub';
import { createNotificationService } from './notifications';
import { createOrgService } from './orgs';
import { createPerformanceService } from './performance';
import { createRoleService } from './roles';
import { createSignatureService } from './signatures';
import { createStaffService } from './staff';
import { createStudentService } from './students';
import { createTrainingService } from './training';

/**
 * 服務組（engine 驅動）——mock provider 與未來 apps/api（Nitro）共用同一組，
 * 保證兩邊業務邏輯是「同一份程式碼」而非各自實作（ADR-002 可延續的實質保證）。
 */
export function createServices(engine: MockEngine) {
    return {
        auth: createAuthService(engine),
        orgs: createOrgService(engine),
        branches: createBranchService(engine),
        staff: createStaffService(engine),
        roles: createRoleService(engine),
        students: createStudentService(engine),
        contracts: createContractService(engine),
        bookings: createBookingService(engine),
        training: createTrainingService(engine),
        signatures: createSignatureService(engine),
        finance: createFinanceService(engine),
        performance: createPerformanceService(engine),
        dashboard: createDashboardService(engine),
        admin: createAdminService(engine),
        notifications: createNotificationService(engine),
        files: createFileService(engine),
        hub: createHubService(engine),
    };
}

export type ServiceMap = ReturnType<typeof createServices>;
export type ServiceName = keyof ServiceMap;
