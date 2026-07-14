import { ApiError } from '@gymcrm/schemas';
import { MockEngine, type Actor } from './mock/engine';
import { createServices, type ServiceMap } from './mock/services';

/**
 * RPC 傳輸層（ADR-002 可延續性的技術核心）。
 *
 * 同一份 engine 驅動的服務組（createServices）既給瀏覽器內 MockProvider 用，
 * 也給伺服器端用；HttpProvider 透過此協定呼叫伺服器。
 * 契約測試對 mock 與 http 兩個 provider 跑同一套 → 證明頁面換 provider 零改動。
 *
 * 註：這是可運行的 POC 傳輸（單一 /rpc 端點）。M7 正式版改為 docs/03-api-contract.md
 *     的資源型 REST（zod→OpenAPI），但業務邏輯（services）不變。
 */

export interface RpcRequest {
    path: string; // 'students.list' | 'admin.fields.save' | 'hub.sign' ...
    args: unknown[];
}
export interface RpcResponse {
    ok: boolean;
    result?: unknown;
    error?: { code: string; message: string; details?: Record<string, string[]> };
}

/** 依 path 解析並呼叫服務方法（支援巢狀如 admin.fields.list） */
export async function dispatch(services: ServiceMap, path: string, args: unknown[]): Promise<unknown> {
    const parts = path.split('.');
    let obj: Record<string, unknown> = services as unknown as Record<string, unknown>;
    for (const p of parts.slice(0, -1)) {
        obj = obj[p] as Record<string, unknown>;
        if (!obj) throw new ApiError('NOT_FOUND', `rpc path ${path}`);
    }
    const method = obj[parts[parts.length - 1]!];
    if (typeof method !== 'function') throw new ApiError('NOT_IMPLEMENTED', `rpc ${path}`);
    return await (method as (...a: unknown[]) => Promise<unknown>).apply(obj, args);
}

/**
 * 伺服器端 RPC 處理器：持有一個 engine（伺服器狀態），每次請求依 actor header 設定身分。
 * 回傳一個純函式 handler(body, actorHeader) → RpcResponse，方便包進任何 HTTP 框架
 * （apps/api 的 Nitro、或測試用的 node:http）。
 */
export function createRpcHandler(opts: { seedVersion: number; buildSeed: () => Record<string, unknown[]>; ephemeral?: boolean }) {
    let currentActor: Actor | null = null;
    const engine = new MockEngine({ getActor: () => currentActor, ephemeral: opts.ephemeral }, opts.seedVersion, opts.buildSeed);
    const services = createServices(engine);

    return {
        engine,
        async handle(req: RpcRequest, actor: Actor | null): Promise<RpcResponse> {
            currentActor = actor;
            try {
                if (req.path === '__demo.reset') {
                    await engine.reset();
                    return { ok: true, result: null };
                }
                const result = await dispatch(services, req.path, req.args);
                return { ok: true, result };
            } catch (e) {
                if (e instanceof ApiError) return { ok: false, error: { code: e.code, message: e.message, details: e.details } };
                return { ok: false, error: { code: 'INTERNAL_ERROR', message: e instanceof Error ? e.message : 'unknown' } };
            } finally {
                currentActor = null;
            }
        },
    };
}
