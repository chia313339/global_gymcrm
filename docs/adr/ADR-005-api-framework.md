# ADR-005: 正式 API 採 Nitro（h3）部署 Cloud Run

狀態：🕒 已決策、M7 生效

## 決策
`apps/api` 使用 Nitro（Nuxt 同源的 server 引擎）＋ h3，Docker 化部署 Cloud Run；路由 `/v1/*` 依 [03-api-contract.md](../03-api-contract.md) REST 風格；驗證直接 import `@gymcrm/schemas` zod；OpenAPI 由 zod-to-openapi 產生。

## 理由
1. 與前端同生態（Nuxt/Nitro/TS）：一套語言、一套 lint/test 工具、monorepo 內共享 schema 零摩擦。
2. Nitro 冷啟動快、體積小，適合 Cloud Run scale-to-zero（dev/staging 成本近零）。
3. 相比 NestJS：本系統 API 是「資源 CRUD＋交易規則」，不需要 Nest 的重框架；相比 Express：Nitro 有型別安全與檔案路由。

## 取捨
- Nitro 的後端生態（ORM 整合文件）較 Nest 少 —— 以 Drizzle（純 TS）避開重度整合需求。
- 若日後需要複雜背景工作，另開 Cloud Run jobs / Cloud Tasks，不塞進 API 服務。
