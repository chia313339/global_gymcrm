# CRM-11 管理後台（`/admin/*`）

## 目的
SaaS 泛用性的心臟：讓每家場館**自行設定**權限、欄位、選單與規則，而不是等原廠客製。僅 `admin.access` 可進入（預設 owner）。

## 子頁一覽

| 路由 | 功能 | 里程碑 |
|---|---|---|
| `/admin/roles` | 角色與權限矩陣 | M2 |
| `/admin/fields` | 自訂欄位管理 | M2 |
| `/admin/options` | 選項集管理 | M2 |
| `/admin/course-types` | 課程類型與扣堂規則 | M3 |
| `/admin/contract-templates` | 合約範本 | M3 |
| `/admin/booking-rules` | 預約規則 | M4 |
| `/admin/import` | CSV 匯入中心 | M2 |
| `/admin/subscription` | 訂閱資訊（唯讀） | M2 |
| `/admin/settings` | 系統設定 | M2 |
| `/admin/audit` | 稽核紀錄 | P1（backlog） |

### 角色與權限 `/admin/roles`
- 左：角色清單（系統角色鎖標示＋自訂角色 CRUD）；右：**權限矩陣**（模組×動作 checkbox，分組摺疊）。
- 規則：owner 角色唯讀；系統角色可微調權限但不可刪；被指派中的角色不可刪（提示受影響人數）。
- 「受影響員工」預覽：存檔前顯示此變更影響哪些人（demo 說服力）。

### 自訂欄位 `/admin/fields`
- Tabs：學生｜員工｜合約｜預約。每 tab 一張欄位表（拖拉排序）。
- **系統欄位（🔒）同列顯示**：鎖圖示，僅可改顯示名稱與順序；不可停用/刪除/改型別（email、姓名等）。
- ＋新增欄位：label、key（自動轉 snake_case，建立後鎖定）、型別（text/textarea/number/date/select/multiselect/boolean/file）、選項集（select 類必選）、必填、啟用。
- 刪除保護：已有資料值的欄位只能「停用」（資料保留），不可硬刪。
- 即時預覽欄：右側顯示該實體表單的 live 預覽（GFormBuilder 直接吃草稿定義）。

### 選項集 `/admin/options`
- 清單：`payment_methods`、`student_goals`、`referral_sources`、`coach_specialties`、`ledger_categories`（收/支分列）… 系統集不可刪、值可增改。
- 值編輯：label、顏色（徽章用）、排序（拖拉）、啟用；**停用不影響歷史資料顯示**。

### 課程類型 `/admin/course-types`
- CRUD：名稱、時長、**扣堂數 sessionCost**（體驗課=0）、行事曆顏色、適用分店、啟用。

### 合約範本 `/admin/contract-templates`
- CRUD：名稱、適用課程類型、**欄位需求矩陣**（每欄位：顯示/必填）、預設分期期數、條款 rich text（quill）。

### 預約規則 `/admin/booking-rules`
- org 級：取消時限（小時）、no-show 是否扣堂、完課未簽提醒時數、剩餘堂數提醒門檻、合約到期提醒天數。
- 說明文字標明每條規則影響的模組（透明可預期）。

### CSV 匯入中心 `/admin/import`
四步精靈：**選對象（學生/員工）→ 下載範本 → 上傳 → 驗證預覽 → 匯入**。
- 範本 CSV 動態生成：固定欄位＋當前自訂欄位（表頭含必填標記與格式說明列）。
- 驗證預覽：全檔解析後表格顯示，錯誤列紅色高亮＋逐欄錯誤訊息（email 格式、必填缺、select 值不在選項、日期格式、重複 email——檔內與庫內都查）。
- 匯入策略：僅匯入合格列（錯誤列匯出「錯誤報告.csv」供修正重傳）；全錯不匯入。上限 500 列/次、檔案 ≤5MB。
- 結果頁：成功 N 筆／失敗 M 筆＋下載錯誤報告。

### 訂閱資訊 `/admin/subscription`
- 唯讀卡：方案、狀態、效期、用量對額度（分店 3/5、員工 12/50、學生 45/500 進度條）。
- 「升級方案」按鈕 → 外連官方網站（金流在官網，本系統不處理）。M7 起由綠界 webhook 更新此資料。

### 系統設定 `/admin/settings`
- 企業名稱、Logo（≤2MB）、時區、幣別、預設語系；**重置示範資料**按鈕（DEMO_MODE 才顯示）。

## 驗收條件
1. 新自訂角色（如「會計」勾 finance.*+performance.view_org）指派後，該員工登入選單正確。
2. 學生新增 select 欄位「轉介來源」→ 學生表單/詳情/篩選/CSV 範本全部自動出現。
3. 系統欄位無法刪除/停用（UI 不提供＋provider 拒絕雙保險）。
4. CSV 匯入 20 列含 3 列錯誤 → 17 成功、錯誤報告可下載且說明精確。
5. 課程類型 sessionCost=2 的課完課後合約扣 2 堂。
6. 非 admin.access 者直接輸入 `/admin/roles` URL → 403。
