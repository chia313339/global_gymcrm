/**
 * 資料層抽象（ADR-002 mock-first）。
 * 頁面只認識這裡的 provider 介面；mock/http 切換不動頁面程式碼。
 * 契約：docs/03-api-contract.md
 */
import type { Actor } from './mock/engine';
import { createMockProvider, type ApiProvider } from './mock/provider';
import { createHttpProvider } from './http';

export const API_MODES = ['mock', 'http'] as const;
export type ApiMode = (typeof API_MODES)[number];

export interface ApiClientConfig {
    mode: ApiMode;
    baseUrl?: string;
    getActor: () => Actor | null;
    /** 測試用：純記憶體、零延遲 */
    ephemeral?: boolean;
    seedVersion: number;
    buildSeed: () => Record<string, unknown[]>;
}

export function createApiClient(config: ApiClientConfig): ApiProvider {
    if (config.mode === 'mock') {
        return createMockProvider({
            getActor: config.getActor,
            ephemeral: config.ephemeral,
            seedVersion: config.seedVersion,
            buildSeed: config.buildSeed,
        });
    }
    // HttpProvider：透過 RPC 呼叫伺服器（apps/api），介面與 mock 完全相同（ADR-002）
    return createHttpProvider({ baseUrl: config.baseUrl ?? '', getActor: config.getActor });
}

export type { ApiProvider };
export type { Actor } from './mock/engine';
export type { StaffSession, StudentSession } from './mock/services/auth';
export type { BookingCreateInput, BookingListItem } from './mock/services/bookings';
export type { ContractCreateInput, ContractListItem } from './mock/services/contracts';
export type { LedgerListItem, ReceivableItem } from './mock/services/finance';
export type { BranchPerf, CoachPerf, PeriodQuery } from './mock/services/performance';
export type { StudentListItem } from './mock/services/students';
export type { StaffWithRoles, AssignmentInput } from './mock/services/staff';
export type { CsvImportReport, CsvRowError } from './mock/services/admin';
export type { TrainingListItem } from './mock/services/training';
export type { SignatureView } from './mock/services/signatures';

// RPC / HTTP 傳輸（apps/api 與 HttpProvider 共用；ADR-002 可延續性）
export { createRpcHandler, dispatch, type RpcRequest, type RpcResponse } from './rpc';
export { createHttpProvider } from './http';

/** service 尚未實作時丟出 */
export class NotImplementedError extends Error {
    constructor(what: string) {
        super(`${what} not implemented yet (see tasks/BOARD.md)`);
        this.name = 'NotImplementedError';
    }
}
