# 09. 品質門檻與 CI 機制

> 原則：**品質門檻寫成 CI，不寫在 prompt 裡**。任何「應該要」的規範，若能自動檢查，就必須變成 `.github/workflows/ci.yml` 裡會紅燈的一步；prompt/文件只負責解釋為什麼。

## 1. 門檻總表（Gate Catalog）

| # | Gate | 指令（本地=CI 同一套） | 擋什麼 | 建置於 |
|---|---|---|---|---|
| G1 | Lint | `pnpm lint` | 程式風格、**頁面直接 fetch（自訂 ESLint 規則 no-direct-fetch）**、跨 app import 邊界 | T-0.5 |
| G2 | Typecheck | `pnpm typecheck`（vue-tsc） | 型別錯誤；schema 變更未同步到用處 | T-0.5 |
| G3 | Unit/Component | `pnpm test`（vitest，覆蓋率門檻：packages 行覆蓋 ≥80%） | 業務規則回歸（扣堂、狀態機、分期試算、權限過濾） | T-0.5 起累積 |
| G4 | 契約測試 | `pnpm test:contract`（vitest，api-client 對 provider 跑同一組行為測試） | mock 與未來 http provider 行為漂移 | T-1.4 |
| G5 | i18n 完整性 | `pnpm i18n:check`（tooling/scripts/check-i18n.mjs） | 8 語系 key 不一致、佔位符不一致、空值、`<template>` 硬編碼 CJK、**`t()` 引用不存在的 key**（防呆） | T-1.1 |
| G6 | Seed 有效性 | `pnpm test --filter @gymcrm/mock-data`（seed 全量過 zod parse＋業務不變量：分期加總=價格、usedSessions=completed 數） | 示範資料壞掉導致 demo 當場出錯 | T-1.5 |
| G7 | Build | `pnpm build`（turbo，crm+hub `nuxt generate`） | 打包失敗、SSR/SPA 相容問題 | T-0.2 |
| G8 | E2E + RWD | `pnpm e2e`（Playwright；projects：crm-desktop 1280、crm-mobile 375、hub-mobile 375、hub-desktop 1280） | 關鍵路徑壞掉；**任何 viewport 出現 body 水平捲動即 fail（全域 fixture 斷言）**；console error 即 fail | T-0.7 起累積 |
| G9 | Demo 主線 | `e2e/demo-path.spec.ts`（合約→排課→完課→簽名→收款 全閉環） | 投資人 demo 腳本被改壞 | T-6.7 |

本地一鍵：`pnpm verify` = G1+G2+G3+G4+G5+G6+G7（e2e 較慢，`pnpm verify:full` 才含 G8/G9）。

## 2. CI Workflow 設計（`.github/workflows/ci.yml`，已隨本 spec 建立）

```
trigger: pull_request（一律跑）、push to main（paths: apps/packages/tooling/e2e）
├─ job: gates      G1→G2→G5→G3+G4+G6（同 job 串行，快速失敗）
├─ job: build      matrix [crm, hub]，產物上傳 artifact（G7）
└─ job: e2e        needs build，下載產物以 preview server 跑 Playwright（G8/G9）
                   失敗自動上傳 trace/screenshot artifact
```

- 所有 job 帶 `if: hashFiles('pnpm-workspace.yaml') != ''` 守門 —— M0 之前（純文件期）CI 自動略過，不會紅燈。
- Concurrency：同 PR 新 push 取消舊 run。
- **Branch protection（需在 GitHub 設定一次，M0 完成時）**：`main` 要求 `gates`、`build (crm)`、`build (hub)`、`e2e` 全綠才可 merge；禁止 force push。CI 是唯一守門員，不靠人記得跑。

## 3. 測試策略（誰負責測什麼）

| 層級 | 位置 | 測什麼 | 不測什麼 |
|---|---|---|---|
| Unit | `packages/*/tests` | 純邏輯：分期試算、扣堂、aging 分桶、權限聯集、CSV 驗證器 | UI |
| Component | `packages/ui/tests` | GFormBuilder 動態渲染、GDataTable 三態 | 樣式細節 |
| 契約 | `packages/api-client/tests/contract` | provider 行為（見 03 §5），**業務規則的唯一權威測試** | — |
| E2E | `e2e/` | 每模組 1–2 條使用者路徑＋RWD＋demo 主線 | 窮舉分支（unit 做） |

E2E 原則：每個任務卡的「驗收條件」中標 `[E2E]` 的條目必須落成 spec 檔，其餘以 unit/契約測試覆蓋。測試檔與任務 ID 對應（`e2e/specs/T-4.3-booking-drag.spec.ts`），review 時可追溯。

## 4. PR 品質機制（人與 AI 的 review 都走同一關）

- PR 模板（`.github/PULL_REQUEST_TEMPLATE.md`）強制：任務 ID、變更摘要、**375px+1280px 截圖**、自評 checklist。
- Review 規則見 [10-workflow.md](10-workflow.md)；merge 條件＝CI 全綠＋review 通過，缺一不可。
- 累積性規範（如「新錯誤碼要加 errors namespace」）一旦重犯：**優先把它變成 lint rule/script**，加進 G1/G5，而不是寫進 review 檢查表 —— 機制的自我強化條款。

## 5. 未來擴充（M6/M7 併入，不阻塞現在）

- Lighthouse CI（效能預算：首屏 <3s on 4G）— M6。
- 視覺回歸（Playwright screenshot diff，關鍵頁基準圖）— M6 評估。
- a11y 掃描（axe-core 於 e2e 內，先 warning 後轉 fail）— M6。
- `deploy-dev.yml`：main 綠燈後自動部署 Firebase Hosting（需 secrets 設定，見 workflow 檔註解）— M6。
- API 上線後：OpenAPI schema diff 檢查（breaking change 警報）— M7。
