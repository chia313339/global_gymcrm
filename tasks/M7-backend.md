# M7 後端接軌（demo 後啟動）

> 出口條件：`NUXT_PUBLIC_API_MODE=http` 下，契約測試與 demo-path e2e 全綠 —— 頁面零改動。
> 通用規格：[docs/01](../docs/01-architecture.md) §4–§5、[docs/03](../docs/03-api-contract.md) §4、[ADR-003](../docs/adr/ADR-003-database.md)、[ADR-005](../docs/adr/ADR-005-api-framework.md)、[ADR-006](../docs/adr/ADR-006-hub-otp.md)
> 註：本里程碑卡片為粗粒度（每卡開工前先細拆子卡入 BOARD）；資安強化（IAM 收斂、稽核、備份演練）屬 staging 前置，另立 M8。

### T-7.1｜Terraform 基礎
- **產出**：`infra/terraform`：GCS state backend、envs/dev、modules（project-services/identity-platform/hosting/run/sql/storage/secret-manager/artifact-registry）骨架；`terraform plan` 於 dev 可跑。
- **驗收**：dev project `terraform apply` 建出基礎資源；README 含 bootstrap 步驟；state 不入版控。

### T-7.2｜Identity Platform（CRM）
- **產出**：email/password provider 啟用；custom claims 設計（orgId/staffId/roleKeys）；auth service http 實作；demo 帳號遷移腳本。
- **驗收**：CRM 以真帳號登入取得 ID token；claims 正確；登入 e2e 對 dev 環境綠。

### T-7.3｜HUB email link 正式化
- **產出**：Identity Platform email link 流程接入 HUB auth service；UI 文案切換（ADR-006 第一階段）。
- **驗收**：真 email 收信登入成功；webview 問題實測記錄（決定是否啟動 OTP 二階段）。

### T-7.4｜apps/api Nitro 骨架
- **產出**：Nitro app＋`/v1` 路由框架、zod 請求驗證 middleware、ApiError 格式、ID token 驗證、OpenAPI 產生（zod-to-openapi）、Dockerfile。
- **驗收**：`/v1/healthz` 與首個資源（branches）在本機 docker 跑通；OpenAPI json 可產出。

### T-7.5｜Cloud SQL + Drizzle
- **產出**：Drizzle schema（自 @gymcrm/schemas 對齊）、migration 流程、多租戶 orgId 欄位與索引、dev 用 docker-compose postgres。
- **驗收**：migration 可重放；seed 匯入 postgres；交易案例（收款原子性）整合測試綠。

### T-7.6｜HttpProvider 契約雙跑
- **產出**：HttpProvider 全 service 實作；契約測試矩陣跑 mock+http；業務規則（扣堂/狀態機/衝突/void）平移到 API。
- **驗收**：**同一套契約測試兩 provider 全綠**（本里程碑的核心驗證）；demo-path e2e 指向 dev API 綠。

### T-7.7｜GCS 檔案儲存
- **產出**：files service http 實作（簽名 URL 上傳）；簽名/合約檔/照片三 bucket 與生命週期；IndexedDB 資料遷移工具（demo 資料可拋棄則略）。
- **驗收**：上傳 5MB 限制在 API 層強制；簽名影像 hash 落庫可驗證。

### T-7.8｜Cloud Run 部署管線
- **產出**：`deploy-api.yml`（build→Artifact Registry→Cloud Run，dev）；環境變數/secret 注入；前端 http 模式部署切換文件。
- **驗收**：push main 自動部署 dev API；rollback 步驟演練一次並記錄。

### T-7.9｜綠界訂閱 webhook
- **產出**：`/webhooks/ecpay` 端點（官網金流成功→更新 org Subscription）；簽章驗證；冪等處理；`/admin/subscription` 讀真資料。
- **驗收**：以綠界測試環境模擬訂閱事件，訂閱狀態/額度正確更新；重送事件不重複生效。
