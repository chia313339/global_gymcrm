# ADR-007: 採用 Nuxt 4（4.4.8+）與相依對齊

狀態：✅ 已採納（2026-07-14，M0 實作時定案）

## 背景
模板原鎖 `nuxt: ^3.13.2`，2026-07 安裝會解析到 3.21.8。實測發現 **3.21.x 全線在 `ssr: false` 下 `nuxt dev` 損壞**（`No entry found in rollupOptions.input`、`Vite Node IPC socket path not configured`；上游 [nuxt#35033](https://github.com/nuxt/nuxt/issues/35033)、[nuxt#35072](https://github.com/nuxt/nuxt/issues/35072)），僅 build/generate 正常。3.x 線無已修復版本可退（3.21.5/3.21.7 皆實測失敗）。

## 決策
1. 兩個 app 採 **`nuxt: ^4.4.8`**（該 regression 已修復）。Nuxt 4 對本專案無結構破壞：`app/` 目錄不存在時自動沿用根目錄結構（pages/components/layouts），已實測 dev/generate/typecheck/e2e 全綠。
2. 相依一併對齊 Nuxt 4 世代：
   - `@nuxtjs/i18n: ^10`（v8 與 unhead v2 不相容）；locale 檔案依 v10 慣例移至 `apps/*/i18n/locales/`，`i18n.config.ts` 移至 `apps/*/i18n/`；`lazy` 選項已移除（預設 lazy）。
   - `pinia: ^3` + `@pinia/nuxt: ^0.11`（vue-router 5 / @nuxt/schema 4.4.6 peer 對齊）。
3. head meta 不再使用 `hid`（unhead v2 移除）。
4. `vue-height-collapsible` 無型別 → `apps/*/types/vendor.d.ts` shim。

## 影響與注意
- Vristo 模板為 Nuxt 3 時代所寫；後續自 `vristo-nuxt-main` 移植元件時，若遇 Nuxt 4 行為差異（如 `useAsyncData` 預設值、app dir 慣例），修正並記錄於本 ADR 附註。
- e2e webServer 需以 `../node_modules/.bin/serve` 直接呼叫（`pnpm exec` 會改變 cwd 使相對路徑失效）。
- CI `.nvmrc = 22`；本機 Node 25 實測可用。
