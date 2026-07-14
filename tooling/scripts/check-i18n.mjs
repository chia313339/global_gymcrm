#!/usr/bin/env node
/**
 * G5 i18n 完整性門檻（docs/09-quality-ci.md、docs/05-i18n.md）
 * 1) packages/i18n/locales/{locale}.json：8 語系 key 一致、佔位符一致、無空值、
 *    非 CJK 語系無中文殘留
 * 2) apps 的 pages/components/layouts .vue：硬編碼中文掃描（白名單：i18n-allowlist.txt）
 * locale 檔尚未產生時（M1 前）僅執行第 2 項。修復用 gen-i18n.mjs / i18n-sync skill。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const LOCALES = ['zh-TW', 'zh-CN', 'en', 'vi', 'th', 'id', 'ja', 'ko'];
const BASE = 'zh-TW';
const NON_CJK = ['en', 'vi', 'th', 'id'];
const CJK_RE = /[一-鿿]/;

let failed = false;
const fail = (msg) => {
    failed = true;
    console.error(`  ✗ ${msg}`);
};

// ---------- 1) locale 檔一致性 ----------
const localesDir = path.join(ROOT, 'packages/i18n/locales');
const basePath = path.join(localesDir, `${BASE}.json`);
if (!fs.existsSync(basePath)) {
    console.log(`ℹ packages/i18n/locales/${BASE}.json 尚未產生（gen-i18n.mjs），略過 locale 檢查`);
} else {
    const flat = (obj, prefix = '') =>
        Object.entries(obj).flatMap(([k, v]) => (v !== null && typeof v === 'object' ? flat(v, `${prefix}${k}.`) : [[`${prefix}${k}`, String(v)]]));
    const readLocale = (locale) => {
        const p = path.join(localesDir, `${locale}.json`);
        if (!fs.existsSync(p)) return null;
        return new Map(flat(JSON.parse(fs.readFileSync(p, 'utf8'))));
    };
    const placeholders = (s) =>
        [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

    const baseMap = readLocale(BASE);
    for (const [k, v] of baseMap) if (v.trim() === '') fail(`${BASE}: 空值 ${k}`);

    for (const locale of LOCALES.filter((l) => l !== BASE)) {
        const map = readLocale(locale);
        if (!map) {
            fail(`${locale}: locales/${locale}.json 不存在`);
            continue;
        }
        for (const [k, v] of baseMap) {
            if (!map.has(k)) {
                fail(`${locale}: 缺 key ${k}`);
                continue;
            }
            const tv = map.get(k);
            if (tv.trim() === '') fail(`${locale}: 空值 ${k}`);
            if (placeholders(tv) !== placeholders(v)) fail(`${locale}: 佔位符不一致 ${k}（[${placeholders(v)}] vs [${placeholders(tv)}]）`);
        }
        for (const k of map.keys()) if (!baseMap.has(k)) fail(`${locale}: 多出 key ${k}`);
        if (NON_CJK.includes(locale)) {
            for (const [k, v] of map) if (CJK_RE.test(v)) fail(`${locale}: 疑似未翻譯（含中文）${k}`);
        }
    }
    if (!failed) console.log(`✓ locale 檔檢查完成（基準 ${BASE}，共 ${baseMap.size} keys × ${LOCALES.length} 語系）`);
}

// ---------- 2) 硬編碼中文掃描 ----------
const allowlistFile = path.join(ROOT, 'tooling/scripts/i18n-allowlist.txt');
const allowlist = fs.existsSync(allowlistFile)
    ? fs.readFileSync(allowlistFile, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
    : [];

const appsDir = path.join(ROOT, 'apps');
if (fs.existsSync(appsDir)) {
    const walk = (dir) =>
        fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
            const p = path.join(dir, e.name);
            return e.isDirectory() ? walk(p) : p.endsWith('.vue') ? [p] : [];
        });
    let scanned = 0;
    for (const app of fs.readdirSync(appsDir).filter((d) => !d.startsWith('.'))) {
        for (const sub of ['pages', 'components', 'layouts']) {
            const dir = path.join(appsDir, app, sub);
            if (!fs.existsSync(dir)) continue;
            for (const file of walk(dir)) {
                const rel = path.relative(ROOT, file);
                if (allowlist.some((a) => rel.startsWith(a))) continue;
                scanned++;
                // 移除 HTML 註解（保留行數）與行內/整行 JS 註解，只留真正的 UI 文字
                const content = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ''));
                content.split('\n').forEach((line, i) => {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return;
                    // 去掉行內 // 註解（避開 URL 的 :// ），再檢查 CJK
                    const codeOnly = line.replace(/([^:])\/\/.*$/, '$1');
                    if (CJK_RE.test(codeOnly)) fail(`硬編碼中文（改用 $t()）：${rel}:${i + 1}`);
                });
            }
        }
    }
    console.log(`✓ 硬編碼掃描完成（${scanned} 個 .vue 檔）`);
}

// ---------- 3) 靜態 t() key 存在性（防呆：t('x.y') 引用的 key 必須存在於 zh-TW） ----------
if (fs.existsSync(basePath)) {
    const baseFlat = new Set();
    const walkKeys = (o, p = '') => Object.entries(o).forEach(([k, v]) => (v !== null && typeof v === 'object' ? walkKeys(v, `${p}${k}.`) : baseFlat.add(`${p}${k}`)));
    walkKeys(JSON.parse(fs.readFileSync(basePath, 'utf8')));

    const scanKeys = (dir) =>
        fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
            const fp = path.join(dir, e.name);
            if (e.isDirectory()) {
                if (!/node_modules|\.nuxt|\.output/.test(fp)) scanKeys(fp);
                return;
            }
            if (!/\.(vue|ts)$/.test(e.name)) return;
            const src = fs.readFileSync(fp, 'utf8');
            for (const m of src.matchAll(/[^\w]t\(\s*['"]([a-zA-Z][\w]*(?:\.[\w]+)+)['"]/g)) {
                if (!baseFlat.has(m[1])) fail(`引用不存在的 i18n key「${m[1]}」：${path.relative(ROOT, fp)}`);
            }
        });
    for (const app of fs.existsSync(appsDir) ? fs.readdirSync(appsDir).filter((d) => !d.startsWith('.')) : []) {
        for (const sub of ['pages', 'components', 'composables']) {
            const dir = path.join(appsDir, app, sub);
            if (fs.existsSync(dir)) scanKeys(dir);
        }
    }
    if (!failed) console.log('✓ 靜態 t() key 存在性檢查通過');
}

if (failed) {
    console.error('\n✗ i18n 檢查未通過 — 規範見 docs/05-i18n.md，修復用 gen-i18n.mjs / .claude/skills/i18n-sync');
    process.exit(1);
}
console.log('✓ i18n 檢查通過');
