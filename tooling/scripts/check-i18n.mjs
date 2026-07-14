#!/usr/bin/env node
/**
 * G5 i18n 完整性門檻（docs/09-quality-ci.md、docs/05-i18n.md）
 * 1) packages/i18n/locales：8 語系 key 一致、佔位符一致、無空值、非 CJK 語系無中文殘留
 * 2) apps 的 pages/components/layouts .vue 檔：硬編碼中文掃描（白名單：i18n-allowlist.txt）
 * locales 尚未建立時（M1 前）僅執行第 2 項。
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
if (!fs.existsSync(path.join(localesDir, BASE))) {
    console.log(`ℹ packages/i18n/locales/${BASE} 尚未建立（T-1.1 交付），略過 locale 檢查`);
} else {
    const flat = (obj, prefix = '') =>
        Object.entries(obj).flatMap(([k, v]) =>
            v !== null && typeof v === 'object' ? flat(v, `${prefix}${k}.`) : [[`${prefix}${k}`, String(v)]],
        );
    const readLocale = (locale) => {
        const dir = path.join(localesDir, locale);
        if (!fs.existsSync(dir)) return null;
        const map = new Map();
        for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
            const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
            for (const [k, v] of flat(data)) map.set(`${f}:${k}`, v);
        }
        return map;
    };
    const placeholders = (s) =>
        [...s.matchAll(/\{(\w+)\}/g)]
            .map((m) => m[1])
            .sort()
            .join(',');

    const baseMap = readLocale(BASE);
    for (const [k, v] of baseMap) if (v.trim() === '') fail(`${BASE}: 空值 ${k}`);

    for (const locale of LOCALES.filter((l) => l !== BASE)) {
        const map = readLocale(locale);
        if (!map) {
            fail(`${locale}: locales/${locale} 目錄不存在`);
            continue;
        }
        for (const [k, v] of baseMap) {
            if (!map.has(k)) {
                fail(`${locale}: 缺 key ${k}`);
                continue;
            }
            const tv = map.get(k);
            if (tv.trim() === '') fail(`${locale}: 空值 ${k}`);
            if (placeholders(tv) !== placeholders(v)) fail(`${locale}: 佔位符不一致 ${k}（zh-TW:[${placeholders(v)}] vs [${placeholders(tv)}]）`);
        }
        for (const k of map.keys()) if (!baseMap.has(k)) fail(`${locale}: 多出 key ${k}（zh-TW 無此 key）`);
        if (NON_CJK.includes(locale)) {
            for (const [k, v] of map) if (CJK_RE.test(v)) fail(`${locale}: 疑似未翻譯（含中文）${k}`);
        }
    }
    console.log(`✓ locale 檔檢查完成（基準 ${BASE}，共 ${baseMap.size} keys）`);
}

// ---------- 2) 硬編碼中文掃描 ----------
const allowlistFile = path.join(ROOT, 'tooling/scripts/i18n-allowlist.txt');
const allowlist = fs.existsSync(allowlistFile)
    ? fs
          .readFileSync(allowlistFile, 'utf8')
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith('#'))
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
                // 註解不是 UI 文案：先移除 HTML 註解（保留行數），再逐行略過 JS 註解行
                const content = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ''));
                content.split('\n').forEach((line, i) => {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return;
                    if (CJK_RE.test(line)) fail(`硬編碼中文（改用 $t()）：${rel}:${i + 1}`);
                });
            }
        }
    }
    console.log(`✓ 硬編碼掃描完成（${scanned} 個 .vue 檔）`);
}

if (failed) {
    console.error('\n✗ i18n 檢查未通過 — 規範見 docs/05-i18n.md，修復用 .claude/skills/i18n-sync');
    process.exit(1);
}
console.log('✓ i18n 檢查通過');
