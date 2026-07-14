/**
 * 資料層抽象（ADR-002 mock-first）。
 * M0 骨架：模式常數與錯誤型別；ApiProvider 介面與 MockProvider 於 T-1.3 / T-1.4 實作。
 * 契約：docs/03-api-contract.md
 */

export const API_MODES = ['mock', 'http'] as const;
export type ApiMode = (typeof API_MODES)[number];

/** service 尚未實作時丟出（逐卡補齊，見 tasks/BOARD.md） */
export class NotImplementedError extends Error {
    constructor(what: string) {
        super(`${what} not implemented yet (see tasks/BOARD.md)`);
        this.name = 'NotImplementedError';
    }
}
