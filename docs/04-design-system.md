# 04. 設計系統與 UIUX 規範（基於 Vristo）

> 素材庫：`vristo-nuxt-main/`（唯讀）。所有 UI 決策以「像原生 Vristo」為準 —— 投資人看到的是一個成熟一致的產品。

## 1. 設計基調

- 字體：Nunito（模板內建）；中文系統字級 fallback `"Noto Sans TC", sans-serif`（M1 加入）。
- 色彩：沿用 Vristo tokens —— `primary #4361ee`、`success #00ab55`、`danger #e7515a`、`warning #e2a03f`、`info #2196f3`、`dark #3b3f5c`。狀態色語意固定：success=已完成/已收款、warning=待處理/即將到期、danger=逾期/no-show、info=排定中。
- 深色模式：**兩個 app 都必須支援**（Vristo 內建 class 切換），demo 亮點之一。
- RTL：不啟用（語系皆 LTR），保留模板能力不移除。
- 教練配色：每位教練固定一個行事曆色（從 8 色盤輪派，存 staff 上），跨頁一致。

## 2. 版型

| | CRM | HUB |
|---|---|---|
| Layout | Vristo `default.vue`：垂直 sidebar + sticky header | 自建 `mobile.vue`：頂部簡易 header + **底部 Tab bar**（首頁/訓練/教練/我的） |
| 桌面表現 | 標準後台 | 內容 `max-w-md` 置中（手機殼視覺），兩側留白 |
| 手機表現 | sidebar 收合為抽屜（模板內建） | 原生 App 感，觸控目標 ≥44px |
| 登入頁 | Vristo `auth/boxed-signin` 改造 | 全螢幕單欄 OTP 流程 |

## 3. RWD 硬性規範（CI e2e 驗證）

- 驗證基準寬度：**375px**（iPhone SE）、**768px**、**1280px**。
- 禁止水平捲動（body 層級）；寬表格必須包 `overflow-x-auto` 容器。
- CRM 的 DataTable 在 <768px 時保留橫向捲動＋凍結第一欄（模板 sticky-header/clone-header 樣式）；關鍵列表（學生、合約）另提供卡片式顯示。
- 行事曆在手機預設「日檢視」，桌面預設「週檢視」。
- 開發流程要求：每個頁面任務完成前，用瀏覽器在 375/1280 兩檔寬度實際操作驗證（`verify-app` skill）。

## 4. 共用元件（`@gymcrm/ui`，自 vristo-nuxt-main 移植改造）

| 元件 | 來源素材 | 用途 |
|---|---|---|
| `GDataTable` | `datatables/*`（@bhplugin/vue3-datatable） | 所有列表：搜尋、排序、分頁、欄位選擇、匯出 CSV |
| `GFormBuilder` | `forms/*` + vuelidate | **schema 驅動表單**：吃「固定欄位＋CustomFieldDef」渲染，含驗證 |
| `GPageHeader` | breadcrumbs + buttons | 頁標題、麵包屑、主要動作鈕 |
| `GStatCard` | `widgets.vue` | 儀表板 KPI 卡（countup 數字） |
| `GChart` | ApexCharts 封裝 | 折線/長條/圓餅，統一色盤與深色模式 |
| `GCalendar` | `apps/calendar.vue`（FullCalendar 6） | 預約行事曆（月/週/日、拖拉、事件配色） |
| `GModal` / `GDrawer` | headlessui | 確認彈窗／右側快速編輯抽屜（排課、快速新增用抽屜） |
| `GEmptyState` | 自製 | 空資料插畫＋引導 CTA（demo 品質關鍵） |
| `GStatusBadge` | `elements/badges` | 各實體狀態統一徽章 |
| `GAvatarStack` | `elements/avatar` | 教練/學生頭像堆疊 |
| `GFileUpload` | `forms/file-upload` | 檔案上傳＋預覽＋大小/型別驗證（5MB） |
| `GSignaturePad` | signature_pad（新增） | HUB 手寫簽名板（支援觸控、重寫、粗細） |
| `GWizard` | `forms/wizards` | 合約建立多步驟 |
| `GTabs` | `components/tabs` | 詳情頁子分頁 |

規則：頁面不得直接使用第三方元件，一律經 `@gymcrm/ui` 封裝（換皮／修 bug 只改一處）。

## 5. 互動模式約定

- 新增/快速編輯 → **Drawer**（不離開列表）；複雜編輯（合約）→ 獨立頁/Wizard。
- 破壞性操作 → sweetalert2 確認（紅色主鈕、需輸入不可逆場景如沖銷原因）。
- 成功回饋 → toast（右上，3s）；表單錯誤 → 欄位下紅字＋頂部摘要。
- 列表三態必備：loading（skeleton）、empty（GEmptyState）、error（重試鈕）。
- 金額顯示：`NT$ 12,000`；負向（支出/沖銷）以 danger 色。
- 日期時間：`2026/07/14 (二) 14:00`；相對時間（3 小時前）用於通知。

## 6. 頁面資訊架構

### CRM sidebar（依權限過濾顯示）
```
儀表板              /
預約系統            /booking（行事曆｜清單）
學生管理            /students
合約管理            /contracts
訓練管理            /training
分店管理            /branches
員工管理            /staff
財務管理            /finance（流水帳｜應收帳款｜報表）
績效管理            /performance（總覽｜分店｜教練）
────────────
個人檔案            /me
管理後台            /admin/*（僅 admin.access）
```

### HUB 底部 Tab
```
首頁 /    訓練 /training    教練 /coaches    我的 /me
```

## 7. 文案原則（i18n 全覆蓋）

- 一律使用 `$t()`，**禁止硬編碼中文**（CI 掃描，見 09）。
- 稱呼：CRM 用「學生」，HUB 對學生自稱介面用「我的」；「堂」為課程單位（剩餘 8 堂）。
- 空狀態文案格式：一句現況＋一個行動（「還沒有任何合約。建立第一份合約，開始追蹤堂數與收款。」）。
- 錯誤文案：說原因＋給下一步，不出現技術詞（error code 僅供客服）。
