import { ApiError, type ErrorCode } from '@gymcrm/schemas';
import type { Actor } from './mock/engine';
import type { ApiProvider } from './mock/provider';
import type { RpcResponse } from './rpc';

export interface HttpProviderConfig {
    baseUrl: string;
    getActor: () => Actor | null;
    fetchImpl?: typeof fetch;
}

/**
 * HttpProvider：與 MockProvider 相同介面，但透過 RPC 呼叫伺服器（ADR-002）。
 * 頁面只認識 useApi() 的介面，切 mock→http 完全無感。
 *
 * 用巢狀 Proxy 動態把 `api.students.list(q)` 轉成 POST /rpc { path:'students.list', args:[q] }。
 */
export function createHttpProvider(config: HttpProviderConfig): ApiProvider {
    const doFetch = config.fetchImpl ?? fetch;

    async function call(path: string, args: unknown[]): Promise<unknown> {
        const actor = config.getActor();
        const res = await doFetch(`${config.baseUrl.replace(/\/$/, '')}/rpc`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                ...(actor ? { 'x-demo-actor': JSON.stringify(actor) } : {}),
            },
            body: JSON.stringify({ path, args }),
        });
        const body = (await res.json()) as RpcResponse;
        if (!body.ok) {
            const err = body.error!;
            throw new ApiError(err.code as ErrorCode, err.message, err.details);
        }
        return body.result;
    }

    // 巢狀方法路徑代理：students.list / admin.fields.save / hub.sign …
    function makeProxy(prefix: string): unknown {
        return new Proxy(function () {} as unknown as object, {
            get(_t, prop: string) {
                if (prop === 'then') return undefined; // 避免被誤當 thenable
                return makeProxy(prefix ? `${prefix}.${prop}` : prop);
            },
            apply(_t, _this, args: unknown[]) {
                return call(prefix, args);
            },
        });
    }

    const root = makeProxy('') as Record<string, unknown>;
    return new Proxy({} as ApiProvider, {
        get(_t, prop: string) {
            if (prop === 'mode') return 'http';
            if (prop === 'engine') return undefined; // http 無本地 engine
            if (prop === 'demo') {
                return {
                    reset: () => call('__demo.reset', []),
                    controls: () => ({ latencyMs: 0 as const, failRate: 0 }),
                    setControls: () => undefined,
                };
            }
            return root[prop];
        },
    });
}
