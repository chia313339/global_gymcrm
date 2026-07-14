# CRM 功能總覽

> 使用者：企業端員工（2B）。PC 優先、RWD 支援手機。未登入不可進入任何頁面。

## 模組地圖與文件索引

| # | 模組 | 路由 | 規格 | 里程碑 |
|---|---|---|---|---|
| 1 | 儀表板 | `/` | [01-dashboard.md](01-dashboard.md) | M3/M4 |
| 2 | 分店管理 | `/branches` | [02-branches.md](02-branches.md) | M2 |
| 3 | 學生管理 | `/students` | [03-students.md](03-students.md) | M2 |
| 4 | 員工管理 | `/staff` | [04-staff.md](04-staff.md) | M2 |
| 5 | 合約管理 | `/contracts` | [05-contracts.md](05-contracts.md) | M3 |
| 6 | 訓練管理 | `/training` | [06-training.md](06-training.md) | M4 |
| 7 | 預約系統 | `/booking` | [07-booking.md](07-booking.md) | M4 |
| 8 | 財務管理 | `/finance` | [08-finance.md](08-finance.md) | M3 |
| 9 | 績效管理 | `/performance` | [09-performance.md](09-performance.md) | M4 |
| 10 | 個人檔案 | `/me` | [10-profile.md](10-profile.md) | M2 |
| 11 | 管理後台 | `/admin/*` | [11-admin.md](11-admin.md) | M2/M3/M4 |

## 核心業務閉環（demo 主線）

```mermaid
sequenceDiagram
    participant 櫃檯/店長 as CRM
    participant 系統
    participant 學生 as HUB
    CRM->>系統: ① 建立學生 + 合約（10堂、分期3期）
    CRM->>系統: ② 行事曆拖拉排課（綁定合約）
    CRM->>系統: ③ 上課後按「完課」→ 自動扣 1 堂
    系統->>學生: ④ HUB 出現「待簽到」提醒
    學生->>系統: ⑤ 手寫簽名 → 影像存證
    系統->>CRM: ⑥ 合約/學生頁顯示簽名紀錄
    CRM->>系統: ⑦ 分期到期 → 應收提醒 → 收款入流水帳
    系統->>CRM: ⑧ 儀表板/績效即時反映
```

## 全站共用頁面模式（所有模組遵守）

- **列表頁**：`GPageHeader`（標題+主要動作）→ 篩選列（分店/狀態/日期/搜尋）→ `GDataTable`（排序、分頁、欄位選擇、匯出 CSV）→ 列點擊進詳情。三態（loading/empty/error）必備。
- **詳情頁**：頂部摘要卡（頭像/名稱/狀態徽章/關鍵數字）＋ `GTabs` 子分頁。
- **快速新增**：右側 `GDrawer`，儲存後列表原地刷新；複雜流程（合約）用 Wizard 獨立頁。
- **自訂欄位**：凡 Student/Staff/Contract/Booking 的表單與詳情，一律由 `GFormBuilder` 讀「固定欄位＋CustomFieldDef」動態渲染 —— 新增自訂欄位不需要改頁面程式。
- **權限**：頁面 `meta.permission`、按鈕 `<GCan>`、資料範圍由 provider 過濾（見 06）。
- 手機（<768px）：篩選列收合為「篩選」按鈕開 Drawer；表格橫向捲動或切卡片檢視。
