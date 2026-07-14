# GymCRM — Claude Code 專案記憶

健身房 SaaS：**CRM**（企業端，2B）＋ **HUB**（學生端，2C 手機優先）。現階段目標：投資人 demo（mock 資料、可延續接後端）。與使用者溝通用**繁體中文**。

## 現在在哪、怎麼開工

- 進度看 `tasks/BOARD.md`（唯一狀態來源）；開發流程照 `docs/10-workflow.md`。
- 「執行下一個任務」→ 用 `dev-task` skill。規格疑義以 `docs/` 為準，不要自己發明。
- 目前階段：**M0–M5 核心完成，雙平台可離線 demo**。`pnpm verify` 全綠、e2e 8/8。下一步 M6 打磨（demo 腳本 e2e、空/錯誤態、seed v2）。
- 技術棧已定：Nuxt 4（^4.4.8）＋ @nuxtjs/i18n v10 + pinia 3 —— ADR-007，不要降版。
- i18n：locale 由 `tooling/scripts/gen-i18n.mjs` 單一主字典產生 `packages/i18n/locales/{locale}.json`（改文案改這裡再 `pnpm i18n:gen`）；apps 透過 `i18n/i18n.config.ts` 匯入。
- app tsconfig 關閉 `noUncheckedIndexedAccess`（與 packages 一致，見兩 app nuxt.config typescript 設定）。
- 尚無 GitHub remote：T-0.6 的 PR/branch protection 驗證擱置中，建 remote 後補做。

## 硬規則（違反 = review 退回，多數有 CI gate 擋）

1. **資料存取只走 `@gymcrm/api-client`**，頁面禁止直接 fetch（ESLint 擋）。業務規則（扣堂、狀態機、衝突、權限範圍）寫在 provider，不寫在頁面 —— 這是未來接後端零改動的關鍵（ADR-002）。
2. **UI 文案零硬編碼**，先寫 zh-TW 再跑 `i18n-sync` 補齊 8 語系（`pnpm i18n:check` 擋）；術語一律查 `docs/05-i18n.md` §4 術語表。
3. **共用元件優先**：表格=GDataTable、表單=GFormBuilder（吃固定+自訂欄位）、確認=GModal/sweetalert2 —— 不要手刻平行版本。
4. **RWD**：每個頁面 375px＋1280px 都要能用；body 不得水平捲動（e2e 全域斷言擋）。動頁面必跑 `verify-app` skill 用瀏覽器實測。
5. **權限三層**：route meta + `<GCan>` + mock provider 二次檢查；資料範圍（org/branch/own）在 provider 過濾。
6. 財務與簽名**只沖銷/不可刪**；系統欄位（email 等 🔒）不可停用刪除。
7. `vristo-nuxt-main/`、`vristo-nuxt-starter/` 是唯讀素材庫：只複製、永不修改。
8. 動 schema 必同步：seed（`mock-data` skill）＋契約測試；seed 改動必 bump seedVersion。

## 常用指令（M0 後生效）

```bash
pnpm dev:crm / dev:hub        # port 3000 / 3001
pnpm verify                   # 本地品質門檻 G1–G7（lint/type/test/契約/i18n/seed/build）
pnpm verify:full              # 加 e2e（G8/G9）
pnpm i18n:check               # 8 語系完整性
```

## 關鍵事實速查

- 語系：zh-TW（預設）/zh-CN/en/vi/th/id/ja/ko；幣別 TWD；時區 Asia/Taipei。
- Demo 帳號：`docs/06-auth-rbac.md` §7（CRM 密碼 demo1234；HUB OTP 123456）。
- 指標口徑：`docs/02-data-model.md` §9（儀表板/績效/財務共用，不得另算）。
- 錯誤碼目錄：`docs/03-api-contract.md` §2。
- Mock 持久化：IndexedDB，`?demo=reset` 重灌。
- FullCalendar 只用免費插件（ADR-004）；正式 DB=Cloud SQL PG（ADR-003）；API=Nitro on Cloud Run（ADR-005）。

## 文件地圖

`docs/00` 願景｜`01` 架構｜`02` 資料模型｜`03` API 契約｜`04` 設計系統｜`05` i18n｜`06` 權限｜`07-crm/` CRM 11 模組｜`08-hub/` HUB｜`09` CI 品質門檻｜`10` 工作流程｜`11` 里程碑｜`12` demo 腳本｜`adr/` 決策記錄

## 永續優化條款

規範被違反兩次以上 → 把它變成 CI gate（lint rule / script），而不是加一條文件（docs/09 §4）。學到的專案知識更新到本檔或對應 skill；spec 落差改 `docs/` 而不是繞過。
