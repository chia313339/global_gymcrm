# M2 人員與後台

> 出口條件：分店/學生/員工 CRUD 全通；後台可自訂角色/欄位/選項並即時生效；CSV 匯入可用；/me 教練檔案可發布。
> 通用規格：[docs/07-crm/02](../docs/07-crm/02-branches.md)、[03](../docs/07-crm/03-students.md)、[04](../docs/07-crm/04-staff.md)、[10](../docs/07-crm/10-profile.md)、[11](../docs/07-crm/11-admin.md)
> 本里程碑每張卡的隱含 DoD：MockProvider 補齊對應 service＋契約測試、i18n 8 語系、375/1280 實測（見 tasks/README §規則 2）。

### T-2.1｜分店列表與建立
- **依賴**：T-1.8、T-1.9
- **產出**：`/branches` 卡片牆＋建立 Drawer；建立者自動 branch_manager；訂閱上限檢查；branches 契約測試補齊。
- **驗收**：
  - [ ] owner 建立分店後自任店長（RoleAssignment 可查）[E2E]
  - [ ] 超過方案上限被擋＋升級文案
  - [ ] 店長帳號僅見own分店；停用分店灰階且不可再選用
- **Review 重點**：建立者自動店長的邏輯放 provider（非頁面）。

### T-2.2｜分店詳情（時間/場地）
- **依賴**：T-2.1
- **產出**：`/branches/[id]` 五分頁（統計 tab 先數字卡無圖）；營業時間週編輯器；RoomResource CRUD。
- **驗收**：
  - [ ] 營業時間多時段編輯存讀正確（跨午休兩段）
  - [ ] 場地增改停用；最後一位店長不可移除
  - [ ] 人員 tab 正確列出該店 RoleAssignment
- **Review 重點**：WeekHours 資料結構的時區無關性（純 HH:mm）。

### T-2.3｜學生列表
- **依賴**：T-1.9
- **產出**：`/students` GDataTable＋篩選列＋<768px 卡片切換；匯出 CSV（students.export 權限）。
- **驗收**：
  - [ ] 搜尋 name/email/phone、分店/狀態/教練/標籤篩選可組合 [E2E]
  - [ ] 剩餘堂數欄=有效合約加總（seed 對數）
  - [ ] 375px 卡片模式可完成找人→進詳情
- **Review 重點**：篩選條件進 URL query（可分享/返回保留）。

### T-2.4｜學生新增/編輯
- **依賴**：T-2.3
- **產出**：Drawer＋GFormBuilder（固定＋自訂欄位）；email 租戶內唯一；成功後引導動線。
- **驗收**：
  - [ ] 缺 email/格式錯→欄位錯誤；重複 email→提示連到既有學生
  - [ ] 自訂欄位（先手植一筆 select 定義於 seed）正確渲染與存值
  - [ ] 編輯載入既有值含 custom map
- **Review 重點**：GFormBuilder 是唯一表單路徑（不得另寫死表單）。

### T-2.5｜學生健康資料與體測
- **依賴**：T-2.4
- **產出**：詳情「健康資料」tab：HealthProfile 表單＋HealthRecord 時序表＋體重/體脂 GChart 折線＋新增體測 Drawer。
- **驗收**：
  - [ ] 傷病史/緊急聯絡人 CRUD；教練注意事項顯示於摘要卡 tooltip
  - [ ] 新增體測後圖表即時更新；空資料顯示引導
  - [ ] bmi 自動計算（身高體重齊時）
- **Review 重點**：健康資料權限（coach 可見own學生；front_desk 唯讀）。

### T-2.6｜學生詳情分頁骨架與備註
- **依賴**：T-2.4
- **產出**：`/students/[id]` 摘要卡＋六 tab 骨架（合約/上課/簽到先空狀態佔位，M3/M4/M5 填充）；備註 tab 時間軸 CRUD；HUB 邀請鈕（demo 直接 activated）。
- **驗收**：
  - [ ] 摘要卡：剩餘堂數大字、狀態、HUB 狀態正確
  - [ ] 備註新增/顯示（記錄人+時間）；流失預警圖示規則生效（seed 有一位 30 天未上課者）
  - [ ] 封存：有有效合約者被擋；封存後列表預設不出現
- **Review 重點**：tab 骨架的資料接口先定好（後續里程碑填充不動結構）。

### T-2.7｜員工列表與新增
- **依賴**：T-1.9
- **產出**：`/staff` 列表（身分徽章多枚）＋新增 Drawer（含身分指派區：角色×範圍多列）。
- **驗收**：
  - [ ] 建立「教練＋櫃檯」雙身分員工，登入後選單=權限聯集 [E2E]
  - [ ] 至少一列身分的驗證；invited→active 一鍵轉換
  - [ ] email 唯一檢查
- **Review 重點**：RoleAssignment 寫入與 T-1.7 scope 過濾的一致性。

### T-2.8｜員工詳情與身分管理
- **依賴**：T-2.7
- **產出**：`/staff/[id]` 四 tab；身分增刪；有效權限聯集預覽表；停用/離職處置。
- **驗收**：
  - [ ] 移除店長身分→該員工即時失去財務選單（session 重算）
  - [ ] 停用最後一位 owner 被擋
  - [ ] 教練檔案 tab 唯讀預覽本人 CoachProfile
- **Review 重點**：權限預覽表直接複用 useCan 的運算（不能兩套邏輯）。

### T-2.9｜admin：角色權限矩陣
- **依賴**：T-2.8
- **產出**：`/admin/roles`：角色清單＋權限矩陣編輯＋受影響員工預覽；系統角色保護規則。
- **驗收**：
  - [ ] 新自訂角色「會計」（finance.*+performance.view_org）指派後選單正確 [E2E]
  - [ ] owner 唯讀；被指派中角色不可刪（顯示人數）
  - [ ] 矩陣變更即時反映到受影響者（重登或 session 刷新）
- **Review 重點**：permission catalog 從 schemas 常數生成矩陣（不得手寫清單）。

### T-2.10｜admin：自訂欄位
- **依賴**：T-2.4
- **產出**：`/admin/fields` 四 entity tabs＋欄位 CRUD＋拖拉排序＋系統欄位鎖＋live 預覽（GFormBuilder 吃草稿）。
- **驗收**：
  - [ ] 新增 select 欄位「轉介來源」→ 學生表單/詳情/列表篩選零改碼出現 [E2E]（demo 主打）
  - [ ] 系統欄位不可刪/停用/改型別（UI＋provider 雙擋）
  - [ ] 有資料的欄位只能停用；key 建立後鎖定
- **Review 重點**：這張卡是 SaaS 泛用性的靈魂 —— FormBuilder/列表/篩選/CSV 四處消費是否都吃同一份定義。

### T-2.11｜admin：選項集/系統設定/訂閱
- **依賴**：T-1.8
- **產出**：`/admin/options`（值 CRUD＋顏色＋排序＋停用不影響歷史）；`/admin/settings`（org 基本資料＋重置示範資料鈕）；`/admin/subscription`（唯讀方案卡＋用量進度條＋外連官網）。
- **驗收**：
  - [ ] 新增付款方式選項→財務記帳 Drawer 即出現
  - [ ] 停用選項後歷史資料仍正常顯示、新表單不可選
  - [ ] 用量進度條數字與實際筆數一致
- **Review 重點**：系統選項集（ledger_categories 等）的保護。

### T-2.12｜admin：CSV 匯入中心
- **依賴**：T-2.10
- **產出**：`/admin/import` 四步精靈（學生/員工）：動態範本下載、解析、驗證預覽（錯誤列紅色+逐欄訊息）、部分匯入＋錯誤報告.csv；上限 500 列/5MB。
- **驗收**：
  - [ ] 20 列含 3 錯（email 格式/必填缺/select 值非法）→ 17 成功+報告precise [E2E]
  - [ ] 範本包含自訂欄位欄；重複 email（檔內+庫內）擋下
  - [ ] 全錯檔案不匯入；超限提示
- **Review 重點**：驗證器單元測試覆蓋每種錯誤型態（unit 層，不靠 e2e 窮舉）。

### T-2.13｜個人檔案 /me
- **依賴**：T-1.9
- **產出**：`/me` 三 tab：基本資料（頭像裁切）、教練檔案（5 照片牆+證照+發布開關+HUB 預覽 modal）、帳號安全（改密碼 mock）。
- **驗收**：
  - [ ] 第 6 張照片/3MB 照片前端即擋；拖拉排序存讀正確
  - [ ] 發布開關與預覽 modal（複用 HUB 元件）
  - [ ] 語言偏好存 profile，重登記憶
- **Review 重點**：照片存 IndexedDB 的 FileAsset 流程（與 M3 合約文件共用 files service）。
