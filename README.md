# GymCRM — 健身房 SaaS（CRM + HUB）

企業專用健身房管理系統：**CRM**（分店/學生/合約/排課/財務/績效，2B）＋ **HUB**（學生課表/訓練紀錄/**手寫簽到舉證**，2C 手機優先）。8 語系、可自訂欄位與權限的多租戶 SaaS。

**現況**：spec ✅ → M0 骨架 ✅（2026-07-14，`pnpm verify` 與 e2e 全綠）→ 下一步：M1 地基。目標：可延續接後端的投資人 demo。

## 快速導覽

| 想知道… | 看這裡 |
|---|---|
| 產品做什麼、demo 要演什麼 | [docs/00-vision.md](docs/00-vision.md)、[docs/12-demo-script.md](docs/12-demo-script.md) |
| 技術架構（monorepo/GCP/mock-first） | [docs/01-architecture.md](docs/01-architecture.md)、[docs/adr/](docs/adr/) |
| 資料模型與 API 契約 | [docs/02-data-model.md](docs/02-data-model.md)、[docs/03-api-contract.md](docs/03-api-contract.md) |
| 每個功能的規格 | [docs/07-crm/](docs/07-crm/00-overview.md)（11 模組）、[docs/08-hub/](docs/08-hub/00-overview.md) |
| 現在做到哪、下一張任務卡 | [tasks/BOARD.md](tasks/BOARD.md)（79 張卡，M0–M7） |
| 品質怎麼把關（CI 門檻 G1–G9） | [docs/09-quality-ci.md](docs/09-quality-ci.md)、[.github/workflows/ci.yml](.github/workflows/ci.yml) |
| 開發流程與 review | [docs/10-workflow.md](docs/10-workflow.md) |

## 技術棧

Nuxt 4 + Vue 3 + TypeScript + Tailwind（[Vristo 模板](vristo-nuxt-main/)為 UI 基底）｜pnpm + Turborepo monorepo｜zod schema 單一真相｜demo 期：瀏覽器內 MockProvider（IndexedDB）｜未來：GCP（Firebase Hosting / Cloud Run / Cloud SQL / Identity Platform / GCS）+ Terraform。

## 執行 demo

前置需求：Node ≥ 20（建議照 `.nvmrc` 用 22）、pnpm 9（首次 `corepack enable` 讓它自動裝好 9.15.9）。

```bash
# 0. 全新 clone 必先安裝相依（否則會出現 "nuxt: command not found" / node_modules missing）
pnpm install

# 一般：兩個獨立 app（mock 資料，離線）
pnpm dev:crm        # http://localhost:3000   一鍵登入四角色
pnpm dev:hub        # http://localhost:3001   mia@student.demo / OTP 123456

# 單一 origin（跨平台 live 閉環：HUB 簽名 → CRM 即時看到）
pnpm demo:serve     # 首次會 build CRM+HUB（約 1–3 分鐘）→ CRM localhost:8080/ · HUB localhost:8080/hub/
```

## 進階：同一份前端，對「真實 HTTP 後端」執行（可延續性證明）

證明 demo 不是拋棄式原型 —— 同一份頁面程式碼，切一個環境變數就從瀏覽器內 mock 換成真實 HTTP 後端，**零頁面改動**（ADR-002）：

```bash
pnpm --filter api start                                   # 啟動 RPC 後端（:8787，記憶體）

# CRM 或 HUB 皆可 http 模式建置，UI 完全相同、資料全走 POST /rpc（零頁面改動）
NUXT_PUBLIC_API_MODE=http NUXT_PUBLIC_API_BASE_URL=http://localhost:8787 pnpm --filter crm generate
NUXT_PUBLIC_API_MODE=http NUXT_PUBLIC_API_BASE_URL=http://localhost:8787 pnpm --filter hub generate
npx serve -s apps/crm/.output/public                      # 開啟 → 每個請求都是打後端
```

`packages/api-client/tests/contract/dual-run.spec.ts` 對 MockProvider 與真實 HTTP 伺服器跑**兩平台**核心閉環（CRM 建約→完課扣堂→收款；HUB view-as 唯讀）並斷言結果一致；兩平台 UI 亦皆經瀏覽器實測在 http 模式下運行。正式 M7 把 RPC 換成 REST、記憶體換成 Cloud SQL，但業務邏輯（`createServices`）不變。

## 用 Claude Code 開發

本 repo 內建 skills 與記憶（[CLAUDE.md](CLAUDE.md)）。常用指令：

- 「**執行下一個任務**」— 自動從看板取卡、開發、驗證、發 PR（dev-task skill）
- 「**執行 T-2.10**」— 指定任務卡
- 「**準備 demo**」— 重置資料＋16 步彩排（demo-prep skill）

> `vristo-nuxt-main/`（完整元件示範）與 `vristo-nuxt-starter/`（乾淨基底）為唯讀素材庫，只複製不修改。
