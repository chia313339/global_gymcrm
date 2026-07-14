# 01. 系統架構

> 相關 ADR：[ADR-001 Monorepo](adr/ADR-001-monorepo.md)、[ADR-002 Mock-first](adr/ADR-002-mock-first.md)、[ADR-003 資料庫](adr/ADR-003-database.md)、[ADR-005 API 框架](adr/ADR-005-api-framework.md)

## 1. Monorepo 結構

pnpm workspaces + Turborepo，Node 22 LTS，全 TypeScript。

```
global_gymcrm/
├── apps/
│   ├── crm/                  # 企業端（Nuxt 4 SPA，源自 vristo-nuxt-starter）
│   ├── hub/                  # 學生端（Nuxt 4 SPA，行動優先 shell）
│   └── api/                  # 【M7】Nitro API server → Cloud Run
├── packages/
│   ├── schemas/              # @gymcrm/schemas — zod schema + TS 型別（唯一真相來源）
│   ├── api-client/           # @gymcrm/api-client — provider 抽象層（mock / http）
│   ├── mock-data/            # @gymcrm/mock-data — 種子資料工廠與 demo 劇本
│   ├── ui/                   # @gymcrm/ui — 跨 app 共用元件（DataTable、FormBuilder…）
│   ├── i18n/                 # @gymcrm/i18n — 8 語系 locale JSON + 術語表
│   └── config/               # @gymcrm/config — 共用 eslint / tsconfig / tailwind preset
├── tooling/
│   └── scripts/              # i18n 檢查、seed 驗證等 CI gate 腳本
├── infra/
│   └── terraform/            # 【M7】GCP IaC（envs: dev / staging / prod）
├── e2e/                      # Playwright 測試（跨 app）
├── docs/                     # 本 spec
├── tasks/                    # 任務板與任務卡
├── .claude/skills/           # Claude Code 開發技能
├── .github/workflows/        # CI（品質門檻）
├── vristo-nuxt-main/         # 【素材庫，唯讀】完整版模板，元件從這裡移植
└── vristo-nuxt-starter/      # 【素材庫，唯讀】starter，app 初始化來源
```

規則：
- `vristo-nuxt-*` 兩個資料夾**永不修改**，只作為複製來源；完成 M0 後加入 `.gitignore` 之外持續保留（本機素材）但不進 CI。
- 兩個 app 不得互相 import；共用程式碼一律下沉到 `packages/*`。
- 頁面**禁止直接 fetch**，一律經 `@gymcrm/api-client`（ESLint 規則強制，見 [09-quality-ci.md](09-quality-ci.md)）。

## 2. 前端架構（demo 期即定案）

- **Nuxt 4（^4.4.8，[ADR-007](adr/ADR-007-nuxt4.md)），`ssr: false`，`nuxt generate` 產出純靜態 SPA** → Firebase Hosting 直接服務，無 server 依賴，demo 可離線。
- 狀態管理 Pinia；驗證 Vuelidate（Vristo 內建慣例）+ zod（schema 層）。
- CRM 沿用 Vristo `default.vue`（sidebar）與 `auth-layout.vue`；HUB 自建 `mobile.vue` layout（底部 Tab、`max-w-md` 置中於桌面）。
- 主要移植元件（自 `vristo-nuxt-main`）：FullCalendar（預約）、`@bhplugin/vue3-datatable`（列表）、ApexCharts（儀表板／績效）、form wizard（合約建立）、file-upload-with-preview（文件）、sweetalert2（確認）、flatpickr（日期）、headlessui（modal/menu）。
- 簽名板：`signature_pad`（新增依賴，HUB 用）。

## 3. 資料層抽象（demo → 正式後端的橋樑，最重要的架構決策）

```
pages/components
      │  只呼叫 useApi().students.list(query) 等 service 方法
      ▼
@gymcrm/api-client        ApiProvider 介面（per-domain services，zod 驗證輸出）
      │
      ├── MockProvider    ← demo：瀏覽器內執行
      │     • @gymcrm/mock-data seed 載入
      │     • IndexedDB 持久化（重整不丟資料）＋「重置示範資料」
      │     • 模擬延遲 150–400ms、可注入錯誤（展示錯誤態）
      │     • 實作與後端相同的分頁／篩選／權限範圍過濾邏輯
      │
      └── HttpProvider    ← M7：呼叫 Cloud Run API，附 Identity Platform ID token
```

- 切換方式：`NUXT_PUBLIC_API_MODE=mock|http`＋`NUXT_PUBLIC_API_BASE_URL`。
- **契約測試**：同一套測試跑 MockProvider 與 HttpProvider（M7），保證行為一致 → 頁面零改動。
- API 介面規格見 [03-api-contract.md](03-api-contract.md)。

## 4. GCP 目標架構（M7 起實作，Terraform 管理）

```
                    ┌─ Firebase Hosting (crm.example.com)  ← apps/crm 靜態檔
Users ─ Cloud CDN ──┤
                    └─ Firebase Hosting (hub.example.com)  ← apps/hub 靜態檔
                                │ HTTPS + ID token
                                ▼
                       Cloud Run (apps/api, Nitro)
                                │
        ┌───────────────┬───────┴────────┬──────────────────┐
        ▼               ▼                ▼                  ▼
  Cloud SQL        Cloud Storage    Identity Platform   Secret Manager
  (PostgreSQL)     (簽名圖/合約檔    (CRM: email+密碼     (DB 密碼、綠界金鑰)
  多租戶單庫        /照片 bucket)     HUB: email link/OTP)
        │
   Cloud Scheduler（逾期帳款掃描、課前提醒）─→ Cloud Run jobs
   官網（獨立系統）─ 綠界 ECPay webhook ─→ Cloud Run /webhooks/ecpay → 更新訂閱狀態
```

- 環境策略：`dev` → `staging` → `prod` 三個 GCP project，同一套 Terraform module、不同 tfvars；state 存 GCS backend。
- 目前僅 dev；資安強化（IAM 最小權限、VPC-SC、CMEK…）列入 staging 前置任務，**demo 期不處理**。
- Terraform 目錄規劃見 [infra/terraform/README.md](../infra/terraform/README.md)。

## 5. 部署管線

| 階段 | 內容 |
|---|---|
| Demo（M6） | GitHub Actions `deploy-dev.yml`：`nuxt generate`（mock 模式）→ Firebase Hosting 兩個 site（crm/hub） |
| M7+ | api：Docker build → Artifact Registry → Cloud Run；前端改 `NUXT_PUBLIC_API_MODE=http` 重新 generate |
| CI 品質門檻 | 見 [09-quality-ci.md](09-quality-ci.md)，全部寫在 `.github/workflows/ci.yml`，不依賴人工/prompt |

## 6. 環境變數約定

| 變數 | 值 | 說明 |
|---|---|---|
| `NUXT_PUBLIC_API_MODE` | `mock` / `http` | 資料層 provider 切換 |
| `NUXT_PUBLIC_API_BASE_URL` | URL | http 模式的 API base |
| `NUXT_PUBLIC_APP` | `crm` / `hub` | app 識別（telemetry、錯誤頁用） |
| `NUXT_PUBLIC_DEMO_MODE` | `1` / `0` | 顯示 demo 輔助（快速登入鈕、OTP 提示、重置資料） |

## 7. 時區／貨幣／格式基準

- 時區：`Asia/Taipei`（org 可設定，demo 固定）；日期顯示 `YYYY/MM/DD`，週一為一週之始。
- 貨幣：`TWD`，金額一律整數（分位不使用小數）；i18n 數字格式化見 [05-i18n.md](05-i18n.md)。
- 所有 timestamp 以 ISO 8601 UTC 儲存，顯示時轉 org 時區。
