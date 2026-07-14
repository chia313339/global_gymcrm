import { createApiServer } from './rpc-server.mjs';

// 本機啟動：pnpm --filter api start（預設 :8787，供 http 模式前端連線）
const PORT = Number(process.env.PORT ?? 8787);
const app = createApiServer({ ephemeral: process.env.EPHEMERAL !== '0' });
app.listen(PORT).then((port) => {
    // eslint-disable-next-line no-console
    console.log(`✓ GymCRM Demo API on http://localhost:${port}  (POST /rpc, GET /healthz)`);
});
