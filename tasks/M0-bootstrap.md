# M0 骨架

> 出口條件：`pnpm dev:crm`／`pnpm dev:hub` 都能開出頁面；`pnpm verify` 全綠；PR 觸發 CI 全綠。
> 通用規格：[docs/01-architecture.md](../docs/01-architecture.md)

### T-0.1｜Monorepo 骨架
- **目標**：repo 成為可安裝、可執行 turbo pipeline 的 pnpm workspace。
- **依賴**：—
- **產出**：根 `package.json`（scripts: dev:crm/dev:hub/build/lint/typecheck/test/test:contract/i18n:check/e2e/verify/verify:full）、`pnpm-workspace.yaml`（apps/*、packages/*、tooling/*、e2e）、`turbo.json`、`.gitignore`（node_modules/.nuxt/.output/dist/.turbo/coverage/playwright-report）、`.nvmrc`（22）、`.editorconfig`。
- **驗收**：
  - [ ] `pnpm install` 成功（Node 22）
  - [ ] `pnpm build` 在空 workspace 下成功結束（無 target 也不報錯）
  - [ ] `vristo-nuxt-main/`、`vristo-nuxt-starter/` 不在 workspace 內、不被 lint/build 掃到
- **驗證**：`pnpm install && pnpm build && git status`（確認無多餘生成物入版控）
- **Review 重點**：turbo pipeline 依賴關係（build 依賴 ^build）；scripts 命名與 docs/09 §1 一致。

### T-0.2｜apps/crm 初始化
- **目標**：以 vristo-nuxt-starter 為底建立 CRM app，本地可跑、可 generate。
- **依賴**：T-0.1
- **產出**：`apps/crm/`（複製 starter 後調整：`ssr: false`、title「GymCRM」、favicon、移除模板行銷字樣；`app.config`/env 讀取 `NUXT_PUBLIC_*`）。
- **驗收**：
  - [ ] `pnpm dev:crm` 開 http://localhost:3000 顯示 Vristo 版面
  - [ ] `pnpm --filter crm generate` 產出 `.output/public`，以靜態伺服器開啟可瀏覽（SPA 確認）
  - [ ] 深色模式切換、sidebar 收合正常（模板功能未破壞）
- **驗證**：dev + generate 各跑一次；瀏覽器 375px/1280px 開首頁。
- **Review 重點**：不要「順手改造」模板 —— 本卡只求乾淨可跑，客製留給後續卡。

### T-0.3｜apps/hub 初始化
- **目標**：HUB app 立起：同 starter 基底，但首頁以佔位的行動版容器呈現。
- **依賴**：T-0.1
- **產出**：`apps/hub/`（port 3001；`layouts/mobile.vue` 雛形：header＋內容＋底部 Tab bar 佔位；桌面 max-w-md 置中）。
- **驗收**：
  - [ ] `pnpm dev:hub` 開 http://localhost:3001 顯示 mobile shell 佔位頁
  - [ ] 1280px 下內容置中、兩側留白；375px 滿版且無水平捲動
  - [ ] generate 成功
- **驗證**：瀏覽器雙寬度實測＋DevTools iPhone 模擬。
- **Review 重點**：mobile.vue 的 safe-area 與 Tab bar 固定定位手法（後續所有 HUB 頁的地基）。

### T-0.4｜packages 六件骨架
- **目標**：`@gymcrm/{schemas,api-client,mock-data,ui,i18n,config}` 空殼可被兩個 app import。
- **依賴**：T-0.1
- **產出**：六個 package（各含 package.json、src/index.ts、tsconfig 引用 config）；apps 加依賴並各 import 一個常數驗證連通。
- **驗收**：
  - [ ] 兩 app 皆可 import `@gymcrm/schemas` 的測試常數並顯示於頁面
  - [ ] `pnpm typecheck` 全 workspace 通過
  - [ ] 循環依賴檢查：ui 不依賴 api-client；schemas 零依賴
- **驗證**：`pnpm typecheck && pnpm dev:crm`（頁面顯示測試常數後移除）。
- **Review 重點**：package 邊界方向（schemas ← api-client ← apps；ui ← apps）。

### T-0.5｜Lint/Test 工具鏈與 pnpm verify
- **目標**：G1/G2/G3 三道門檻可本地執行。
- **依賴**：T-0.4
- **產出**：`packages/config` 內共用 eslint flat config（含規則骨架：`no-direct-fetch`（頁面層禁 `$fetch/fetch/axios`）、import 邊界）、prettier、vitest 設定；每 package 一個示例測試；根 `pnpm verify` 串接。
- **驗收**：
  - [ ] `pnpm lint`/`typecheck`/`test` 各自可跑且綠
  - [ ] 在 apps/crm 頁面寫一個 `fetch()` → lint 紅（規則生效證明），移除後綠
  - [ ] `pnpm verify` 一鍵串完 G1+G2+G3
- **驗證**：故意各弄壞一次確認會紅（門檻是真的）。
- **Review 重點**：eslint 自訂規則的範圍（只擋 pages/components，不擋 api-client 內部）。

### T-0.6｜CI 全綠與 branch protection
- **目標**：`.github/workflows/ci.yml`（spec 期已寫好）在真實 PR 上全綠；main 受保護。
- **依賴**：T-0.5
- **產出**：ci.yml 若與實際 scripts 有出入在本卡修正；`docs/09-quality-ci.md` §2 的 branch protection 設定步驟執行並截圖存 PR。
- **驗收**：
  - [ ] 開測試 PR：gates/build(crm)/build(hub) 三個 check 出現且綠（e2e 於 T-0.7 加入）
  - [ ] 直接 push main 被拒（protection 生效）
  - [ ] 弄壞 lint 的 commit → CI 紅 → 修復 → 綠（全循環驗證）
- **驗證**：實際 PR 流程走一遍。
- **Review 重點**：cache 設定（pnpm store）讓 CI <5 分鐘；`hashFiles` 守門移除（M0 後 workspace 恆存在）。

### T-0.7｜Playwright 骨架（RWD 斷言）
- **目標**：G8 門檻就位：4 個 projects＋全域品質 fixture。
- **依賴**：T-0.6
- **產出**：`e2e/`（playwright.config：crm-desktop 1280×800、crm-mobile 375×812、hub-mobile 375×812、hub-desktop 1280×800；webServer 起兩個 app preview）；全域 fixture：頁面 console error 即 fail、`document.body.scrollWidth <= innerWidth` 斷言；`smoke.spec.ts`（兩 app 首頁載入）。
- **驗收**：
  - [ ] `pnpm e2e` 本地 4 projects 全綠
  - [ ] 故意在 HUB 放超寬元素 → hub-mobile fail（水平捲動斷言生效證明），移除後綠
  - [ ] CI 加入 e2e job（needs build），PR 上四個 check 全綠
- **驗證**：本地與 CI 各一輪。
- **Review 重點**：fixture 的 console error 白名單機制（第三方噪音可登記，預設全擋）。
