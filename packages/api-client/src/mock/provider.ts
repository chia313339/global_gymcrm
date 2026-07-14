import { MockEngine, type Actor, type MockRuntimeOptions } from './engine';
import { createAdminService } from './services/admin';
import { createAuthService } from './services/auth';
import { createBookingService } from './services/bookings';
import { createBranchService } from './services/branches';
import { createContractService } from './services/contracts';
import { createDashboardService } from './services/dashboard';
import { createFinanceService } from './services/finance';
import { createFileService } from './services/files';
import { createHubService } from './services/hub';
import { createNotificationService } from './services/notifications';
import { createOrgService } from './services/orgs';
import { createPerformanceService } from './services/performance';
import { createRoleService } from './services/roles';
import { createSignatureService } from './services/signatures';
import { createStaffService } from './services/staff';
import { createStudentService } from './services/students';
import { createTrainingService } from './services/training';

export interface MockProviderConfig extends MockRuntimeOptions {
    seedVersion: number;
    buildSeed: () => Record<string, unknown[]>;
}

export function createMockProvider(config: MockProviderConfig) {
    const engine = new MockEngine({ getActor: config.getActor, ephemeral: config.ephemeral }, config.seedVersion, config.buildSeed);
    return {
        mode: 'mock' as const,
        engine, // demo 面板與測試用（http provider 無此屬性）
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
        /** demo 輔助（重置/延遲/錯誤注入；DEMO_MODE 面板） */
        demo: {
            reset: () => engine.reset(),
            controls: () => engine.controls(),
            setControls: (c: ReturnType<typeof engine.controls>) => engine.setControls(c),
        },
    };
}

export type ApiProvider = ReturnType<typeof createMockProvider>;
export type { Actor };
