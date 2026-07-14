# ADR-002: Mock-first 資料層（SPA 靜態輸出 + 瀏覽器內 MockProvider）

狀態：✅ 已採納（2026-07-14）——本專案最重要的架構決策

## 決策
1. 兩個前端 app 皆 `ssr: false` + `nuxt generate` 純靜態輸出（Firebase Hosting 直接服務）。
2. 頁面一律經 `@gymcrm/api-client` 的 service 介面取資料；demo 期由 **MockProvider** 在瀏覽器內執行：seed 載入 → IndexedDB 持久化 → 業務規則（扣堂/衝突/權限範圍/狀態機）在 provider 層實作。
3. M7 實作 HttpProvider 呼叫 Cloud Run API；以**同一套契約測試**跑兩個 provider 保證行為一致。

## 理由
- Demo 零後端依賴：可離線、可分享靜態網址、現場不怕網路。
- 「可延續」的實質保證：業務規則寫在 provider（而非頁面），後端接手時規則平移、頁面零改動。
- IndexedDB 讓 demo 過程的操作留存（重整不重來），且能存 5MB 合約檔與簽名影像（localStorage 做不到）。

## 取捨
- 業務規則 demo 期在前端「演」一次、M7 在後端再寫一次 —— 用共用 zod schema＋契約測試把重寫成本與漂移風險降到最低。
- SEO 不需要（皆登入後系統），SPA 無代價。

## 可運行證明（POC，2026-07-14）
已把「可延續」從承諾變成可執行的證據：
- `createServices(engine)`（packages/api-client）是**唯一一份** engine 驅動的業務邏輯，同時給瀏覽器內 MockProvider 與伺服器端用。
- `apps/api`（`pnpm --filter api start`）是可運行的 RPC 伺服器（node http，ephemeral 記憶體），暴露 `POST /rpc`；`HttpProvider` 以相同介面呼叫它。
- **雙 provider 契約測試**（`tests/contract/dual-run.spec.ts`）對 MockProvider 與真實 HTTP 伺服器跑**同一段核心閉環**（建學生→合約→排課→完課扣堂→簽名→收款），斷言兩者結果**完全一致**，且 ApiError（FORBIDDEN/UNAUTHORIZED…）原樣透傳。
- 頁面只呼叫 `useApi()` 介面：切 `NUXT_PUBLIC_API_MODE=mock|http` 即換 provider，**零頁面改動**。

M7 正式版把 RPC 換成 docs/03 的資源型 REST（zod→OpenAPI）、engine 換成 Cloud SQL（ADR-003），但 `createServices` 的業務邏輯不變 —— 這正是本 POC 所保證的。

## 否決的替代方案
- Nuxt server routes 當 mock API：靜態部署後不存在 server，違背「純靜態可分享」。
- 直接先寫真後端：demo 時程風險大，且投資人看不出差異。
