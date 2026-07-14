#!/usr/bin/env node
/**
 * 單一 origin 同時服務 CRM（/）與 HUB（/hub/），讓兩 app 共用 IndexedDB，
 * 使「HUB 簽名 → CRM 即時看到」的跨平台閉環能 live demo（docs/12 策略 2）。
 *
 * 前置：HUB 需以 base /hub/ 重建 → 本腳本會自動處理。
 * 用法：pnpm demo:serve  （預設 http://localhost:8080）
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const PORT = Number(process.env.PORT ?? 8080);
const CRM_DIR = path.join(ROOT, 'apps/crm/.output/public');
const HUB_DIR = path.join(ROOT, 'apps/hub/.output/public');

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
};

function ensureBuilds() {
    if (!fs.existsSync(path.join(CRM_DIR, 'index.html'))) {
        console.log('建置 CRM（base /）…');
        execSync('pnpm --filter crm generate', { cwd: ROOT, stdio: 'inherit', env: { ...process.env, NUXT_APP_BASE_URL: '/' } });
    }
    // HUB 一律以 /hub/ 重建（確保 asset 路徑正確）
    console.log('建置 HUB（base /hub/）…');
    execSync('pnpm --filter hub generate', { cwd: ROOT, stdio: 'inherit', env: { ...process.env, NUXT_APP_BASE_URL: '/hub/' } });
}

function serveFile(res, filePath, spaRoot) {
    let target = filePath;
    if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        // SPA fallback → index.html
        target = path.join(spaRoot, 'index.html');
    }
    if (!fs.existsSync(target)) {
        res.writeHead(404);
        res.end('not found');
        return;
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(target)] ?? 'application/octet-stream' });
    fs.createReadStream(target).pipe(res);
}

ensureBuilds();

http.createServer((req, res) => {
    const url = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (url === '/hub' || url === '/hub/') {
        serveFile(res, path.join(HUB_DIR, 'index.html'), HUB_DIR);
    } else if (url.startsWith('/hub/')) {
        serveFile(res, path.join(HUB_DIR, url.slice('/hub/'.length)), HUB_DIR);
    } else {
        serveFile(res, path.join(CRM_DIR, url.slice(1)), CRM_DIR);
    }
}).listen(PORT, () => {
    console.log(`\n✓ Demo 單一 origin 已啟動（跨平台閉環 live）`);
    console.log(`  CRM  http://localhost:${PORT}/`);
    console.log(`  HUB  http://localhost:${PORT}/hub/`);
    console.log(`  兩者共用 IndexedDB —— HUB 簽名後 CRM 重整即可見。\n`);
});
