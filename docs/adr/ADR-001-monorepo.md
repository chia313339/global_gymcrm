# ADR-001: pnpm workspaces + Turborepo monorepo

狀態：✅ 已採納（2026-07-14）

## 決策
全端單一 repo：`apps/`（crm、hub、未來 api）＋`packages/`（schemas、api-client、mock-data、ui、i18n、config）。工具鏈 pnpm workspaces + Turborepo，Node 22 LTS。

## 理由
1. CRM/HUB 共用大量資產（schema、api-client、UI 元件、i18n）——分 repo 會立刻出現版本同步地獄。
2. 未來 `apps/api` 直接 import `@gymcrm/schemas` 做驗證：**前後端同一份型別**，這是「demo 可延續到後端」的技術基礎。
3. Turborepo 提供 affected-build 與快取，CI 時間可控；比 Nx 輕、學習成本低，適合單人～小團隊。

## 取捨
- 單 repo 權限無法分層（目前無此需求）。
- vristo 模板兩資料夾保留在 repo 內當唯讀素材庫，不納入 workspace、不進 CI。
