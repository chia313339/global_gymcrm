import { createRpcHandler } from '@gymcrm/api-client';
import { buildSeed, SEED_VERSION } from '@gymcrm/mock-data';
import http from 'node:http';

/**
 * GymCRM Demo API（POC）— 以 node:http 包裝共用 RPC 處理器（ADR-002）。
 *
 * 與 MockProvider 共用同一組 engine 驅動的 services，證明「同一份業務邏輯、
 * 兩種傳輸」；HttpProvider 對此伺服器呼叫，契約測試對 mock/http 兩者跑同一套。
 *
 * 正式 M7 改為 Nitro on Cloud Run + Cloud SQL（docs/adr/ADR-005），但 services 不變。
 * ephemeral=true：純記憶體，適合本機 demo 與測試。
 */
export function createApiServer(opts = {}) {
    const handler = createRpcHandler({
        seedVersion: SEED_VERSION,
        buildSeed: () => buildSeed(new Date()),
        ephemeral: opts.ephemeral ?? true,
    });

    const server = http.createServer(async (req, res) => {
        // CORS（demo 前端與 API 不同 origin）
        res.setHeader('access-control-allow-origin', '*');
        res.setHeader('access-control-allow-headers', 'content-type,x-demo-actor');
        res.setHeader('access-control-allow-methods', 'POST,OPTIONS');
        if (req.method === 'OPTIONS') {
            res.writeHead(204).end();
            return;
        }
        if (req.method === 'GET' && req.url === '/healthz') {
            res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
            return;
        }
        if (req.method !== 'POST' || !req.url?.endsWith('/rpc')) {
            res.writeHead(404).end('not found');
            return;
        }
        try {
            const chunks = [];
            for await (const c of req) chunks.push(c);
            const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
            const actorHeader = req.headers['x-demo-actor'];
            const actor = actorHeader ? JSON.parse(Array.isArray(actorHeader) ? actorHeader[0] : actorHeader) : null;
            const result = await handler.handle(body, actor);
            res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result));
        } catch (e) {
            res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: false, error: { code: 'INTERNAL_ERROR', message: String(e) } }));
        }
    });

    return {
        server,
        listen: (port = 0) => new Promise((resolve) => server.listen(port, () => resolve(server.address().port))),
        close: () => new Promise((resolve) => server.close(() => resolve())),
    };
}
