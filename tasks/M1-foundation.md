# M1 地基

> 出口條件：四種角色可登入 CRM 看到權限對應選單；HUB OTP 可登入；語言可切；`pnpm verify` 含 i18n/契約/seed 門檻全綠。
> 通用規格：[docs/02](../docs/02-data-model.md)、[docs/03](../docs/03-api-contract.md)、[docs/05](../docs/05-i18n.md)、[docs/06](../docs/06-auth-rbac.md)

### T-1.1｜i18n 8 語系框架（G5）
- **目標**：8 語系檔案結構就位、兩 app 可切換、CI 有 i18n:check 門檻。
- **依賴**：T-0.7
- **規格**：docs/05
- **產出**：`packages/i18n/locales/{8 語系}/{17 namespace}.json`（先含 common/nav/auth/errors 實際內容，其餘空殼）；兩 app 接 @nuxtjs/i18n（移除模板 16 語系檔）；語言切換器（CRM header／HUB 我的）；`tooling/scripts/check-i18n.mjs`（key 齊全、佔位符一致、空值、template 硬編碼 CJK 掃描）接入 `pnpm i18n:check` 與 CI gates。
- **驗收**：
  - [ ] CRM/HUB 切 8 語系，nav/共用文案即時變化且重整記憶
  - [ ] 刪掉 vi 的一個 key → `i18n:check` 紅；補回 → 綠
  - [ ] 在頁面 template 硬編碼「測試」→ i18n:check 紅（掃描生效）
  - [ ] dayjs/數字格式隨語系變化（formatCurrency/formatDate util 就位）
- **驗證**：`pnpm i18n:check`＋瀏覽器切語言走查。
- **Review 重點**：術語表用詞一致（抽查 vi/th/ja 的「教練/堂數/簽到」）；fallback 鏈 zh-TW。

### T-1.2｜schemas v1
- **目標**：docs/02 全部實體的 zod schema＋TS 型別，成為唯一真相來源。
- **依賴**：T-0.5
- **產出**：`packages/schemas/src/`（entities 依 docs/02 §2–§8；共用：ListQuery/Paged/ApiError/錯誤碼常數/PermissionKey/LocaleCode）；單元測試（合法/非法樣本各一）。
- **驗收**：
  - [ ] docs/02 每個實體都有 schema 且欄位一致（review 對照）
  - [ ] 錯誤碼列舉與 docs/03 §2 完全一致
  - [ ] 測試覆蓋每個 schema 的 parse 成功/失敗案例
- **驗證**：`pnpm test --filter @gymcrm/schemas`
- **Review 重點**：🔒 固定欄位是否 required；衍生欄位（usedSessions、bmi）標注 readonly/由 provider 計算。

### T-1.3｜Mock 引擎（IndexedDB）
- **目標**：可持久化、可重置、可模擬延遲/錯誤的瀏覽器內資料引擎。
- **依賴**：T-1.2
- **規格**：docs/03 §3
- **產出**：`packages/api-client/src/mock/engine.ts`（idb 儲存層：collection get/put/query；DB 版本=seedVersion；latency 150–400ms；錯誤注入開關）；`?demo=reset` 處理；demo 面板元件（DEMO_MODE 顯示：重置鈕、延遲/錯誤開關）。
- **驗收**：
  - [ ] 寫入資料→重整→資料仍在；`?demo=reset` 後回到 seed 原狀
  - [ ] 延遲開關生效（Network 面板可見假延遲）；錯誤注入讓列表顯示錯誤態
  - [ ] seedVersion 變更時自動重建 DB（舊 demo 資料不殘留）
- **驗證**：瀏覽器實測四種情境。
- **Review 重點**：IndexedDB 失敗的降級（隱私模式→記憶體 fallback＋警示）。

### T-1.4｜api-client 與契約測試框架（G4）
- **目標**：ApiProvider 介面全量定義；MockProvider 骨架；契約測試機制跑起來。
- **依賴**：T-1.3
- **規格**：docs/03 §1–§2、§5
- **產出**：service 介面（docs/03 §1 全清單）；MockProvider 實作 auth/orgs/branches 三個 service（其餘 throw NotImplemented，由後續卡逐一補）；`useApi()` composable（兩 app）；`tests/contract/`（provider 參數化測試框架＋auth/branches 首批案例）；`pnpm test:contract` 接入 CI。
- **驗收**：
  - [ ] 頁面經 useApi() 取得分店列表（暫用測試頁）
  - [ ] 契約測試對 MockProvider 綠；框架支援未來塞入 HttpProvider（參數化證明）
  - [ ] 錯誤模型：not found → ApiError{NOT_FOUND}，UI 可辨識
- **驗證**：`pnpm test:contract`
- **Review 重點**：service 回傳一律 zod parse（provider 出口即驗證）；分頁/篩選參數處理共用化。

### T-1.5｜Seed v1：PowerFit 劇本（G6）
- **目標**：固定劇本示範資料：3 分店、12 員工、45 學生、60 合約、±3 週 bookings、3 個月流水帳。
- **依賴**：T-1.2
- **規格**：docs/00 §5、docs/06 §7（demo 帳號固定值）
- **產出**：`packages/mock-data/src/`（工廠函式＋固定 PRNG seed 確保每次生成一致；劇本常數檔：分店/人物/聚光燈學生 mia 的完整故事線）；不變量測試：全量過 zod、分期Σ=price-discount、usedSessions=completed 數、demo 帳號存在。
- **驗收**：
  - [ ] 兩次生成結果 deep-equal（可重現）
  - [ ] 不變量測試綠（G6 生效）
  - [ ] mia 故事線：2 筆待簽到、1 份 8/20 堂合約、下週有課（供 HUB demo）
- **驗證**：`pnpm test --filter @gymcrm/mock-data`
- **Review 重點**：資料的「業務合理性」（營收量級、逾期案例分布）—— 投資人看的就是這些數字。

### T-1.6｜CRM 登入與 session guard
- **目標**：email 登入、未登入全站導向登入頁。
- **依賴**：T-1.4、T-1.5
- **規格**：docs/06 §1、§7
- **產出**：`/auth/login`（vristo boxed-signin 改造＋demo 一鍵登入四鈕）；session store（pinia+localStorage）；全域 route middleware；登出。
- **驗收**：
  - [ ] 未登入開任意 URL → 轉 /auth/login；登入後回原目標頁（redirect query）
  - [ ] 錯誤密碼顯示欄位錯誤；demo 一鍵登入四帳號皆可 [E2E]
  - [ ] 重整保持登入；登出後 session 清除
- **驗證**：e2e `T-1.6-auth.spec.ts`＋手測。
- **Review 重點**：middleware 的 public 頁白名單；session 過期處理（mock 7 天）。

### T-1.7｜RBAC 權限與資料範圍
- **目標**：permission catalog 落地：選單/路由/按鈕/資料四層過濾。
- **依賴**：T-1.6
- **規格**：docs/06 §2–§5
- **產出**：`useCan()`＋`<GCan>`；route meta.permission → 403 頁；sidebar 過濾；MockProvider scope 過濾（branch/own）＋FORBIDDEN 回應；權限單元測試（角色聯集）。
- **驗收**：
  - [ ] 四種 demo 帳號選單與 docs/06 §4 表完全一致 [E2E]
  - [ ] coach 直接輸入 /finance URL → 403；API 層同樣拒絕（雙保險證明）
  - [ ] 店長的分店列表只有信義店（scope 過濾生效）
- **驗證**：e2e 遍歷四帳號×選單快照。
- **Review 重點**：權限聯集運算與 scope 合併（多 RoleAssignment）測試充分。

### T-1.8｜CRM shell 與導覽
- **目標**：docs/04 §6 的資訊架構落地：sidebar、breadcrumb、頁面骨架。
- **依賴**：T-1.7
- **產出**：sidebar 選單（i18n key、權限過濾、active 態）；GPageHeader（title/breadcrumb/actions slot）；403/404 頁；所有一級路由的佔位頁（空狀態卡「本模組於 M2–M4 交付」）。
- **驗收**：
  - [ ] 選單結構與 docs/04 §6 一致；每項可點且 breadcrumb 正確
  - [ ] 375px：sidebar 收合為抽屜、可開合 [E2E]
  - [ ] 404/403 頁有返回動線
- **驗證**：e2e 導覽走查＋手測 RWD。
- **Review 重點**：佔位頁也走 i18n（禁硬編碼）。

### T-1.9｜UI kit v1
- **目標**：`@gymcrm/ui` 首批七件：GDataTable、GFormBuilder、GModal、GDrawer、GEmptyState、GStatusBadge、GStatCard＋toast service。
- **依賴**：T-1.2（FormBuilder 吃 CustomFieldDef 型別）
- **規格**：docs/04 §4–§5
- **產出**：元件＋component 測試（GFormBuilder：8 種欄位型別渲染/驗證/必填；GDataTable：loading/empty/error 三態）；demo 展示頁 `/dev/ui`（僅 DEMO_MODE，元件目錄活文件）。
- **驗收**：
  - [ ] GFormBuilder 動態渲染 8 種型別並回傳正確 payload（含 custom map）
  - [ ] GDataTable 三態、排序、分頁、CSV 匯出可用
  - [ ] 深色模式下所有元件正常（/dev/ui 走查）
- **驗證**：`pnpm test --filter @gymcrm/ui`＋/dev/ui 目測。
- **Review 重點**：props API 穩定性（後面 40 張卡都用它，破壞性改動成本極高）。

### T-1.10｜HUB shell 與 OTP 登入
- **目標**：HUB 底部 Tab 架構＋OTP mock 登入全流程。
- **依賴**：T-1.4、T-1.5
- **規格**：docs/08-hub/00、01（登入段）
- **產出**：mobile layout 完成版（Tab bar、header、頭像選單殼）；`/auth/signin` OTP 流程（6 格輸入、自動跳格、貼上填滿、60s 重發、demo 提示氣泡）；student session guard；四個 Tab 佔位頁。
- **驗收**：
  - [ ] mia OTP 登入成功進首頁佔位；錯 3 次要求重發 [E2E]
  - [ ] 未登入開 /training → 轉 signin；登入後 Tab 導覽正常
  - [ ] 375px 單手可操作；1280px 置中殼版型正確
- **驗證**：e2e `T-1.10-hub-otp.spec.ts`＋手機模擬手測。
- **Review 重點**：OTP 輸入元件的行動端鍵盤行為（inputmode=numeric）。
