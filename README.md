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

## 用 Claude Code 開發

本 repo 內建 skills 與記憶（[CLAUDE.md](CLAUDE.md)）。常用指令：

- 「**執行下一個任務**」— 自動從看板取卡、開發、驗證、發 PR（dev-task skill）
- 「**執行 T-2.10**」— 指定任務卡
- 「**準備 demo**」— 重置資料＋16 步彩排（demo-prep skill）

> `vristo-nuxt-main/`（完整元件示範）與 `vristo-nuxt-starter/`（乾淨基底）為唯讀素材庫，只複製不修改。
