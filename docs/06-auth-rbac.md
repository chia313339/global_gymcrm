# 06. 登入驗證與權限（Auth & RBAC）

## 1. 兩套身分體系

| | CRM（Staff） | HUB（Student） |
|---|---|---|
| 識別 | Staff.email | Student.email |
| Demo（mock） | email + 密碼（seed 帳號，密碼一律 `demo1234`），登入頁提供「一鍵登入」角色按鈕 | email → 6 碼 OTP；demo 模式畫面直接提示驗證碼 `123456` |
| 正式（M7） | GCP Identity Platform email/password；custom claims：`orgId, staffId, roleKeys` | Identity Platform：優先 email link（零後端）、或自建 OTP（Cloud Run 發信）— 見 [ADR-006](adr/ADR-006-hub-otp.md) |
| Session | Pinia store + localStorage `gymcrm.session`（demo）；ID token（M7） | 同左，`gymhub.session` |

**未登入一律導向登入頁**：兩個 app 都掛全域 route middleware，僅 `meta.public = true` 的頁（登入、錯誤頁）可匿名瀏覽。

## 2. Permission Catalog（權限目錄，凍結命名）

| Key | 說明 |
|---|---|
| `booking.view` / `booking.manage` / `booking.complete` | 看課表／排課異動／完課與 no-show 處理 |
| `students.view` / `students.manage` / `students.export` | 學生資料 |
| `contracts.view` / `contracts.manage` / `contracts.void` | 合約；void=終止/作廢 |
| `training.view` / `training.manage` | 訓練紀錄（manage=撰寫） |
| `branches.view` / `branches.manage` | 分店 |
| `staff.view` / `staff.manage` | 員工 |
| `finance.view` / `finance.manage` / `finance.void` | 流水帳與收款／沖銷 |
| `performance.view_own` / `view_branch` / `view_org` | 績效可視層級 |
| `admin.access` / `admin.roles` | 管理後台／角色權限管理 |

## 3. 資料範圍（Scope）— 與權限正交

RoleAssignment 決定範圍：`scope: 'org'`（全企業）或 `scope: 'branch' + branchId`。教練另有隱含範圍 **own**（自己授課的預約、自己名下學生）。

有效權限 = 所有 RoleAssignment 的聯集；查詢時 provider 依最大可視範圍過濾資料（mock 同樣實作 —— demo 切帳號要看得出資料變少）。

## 4. 預設角色 → 權限對照（seed）

| 權限 | owner | branch_manager | coach | front_desk |
|---|---|---|---|---|
| scope | org | branch | branch(own) | branch |
| booking | ✅ 全部 | ✅ 全部 | view(own)+complete(own) | view+manage |
| students | ✅ 全部 | ✅ 全部 | view(own) | view+manage |
| contracts | ✅ 全部 | view+manage | view(own) | view+manage（成交） |
| training | ✅ | view | ✅ manage(own) | view |
| branches | ✅ | view | – | – |
| staff | ✅ | view | – | – |
| finance | ✅ 全部 | view+manage | – | manage（收款） |
| performance | view_org | view_branch | view_own | – |
| admin | ✅ access+roles | – | – | – |

- `owner` 角色不可編輯不可刪；**分店建立者自動獲得該分店 branch_manager 指派**（可再轉讓）。
- 管理後台可新增自訂角色（勾選權限矩陣）並指派給員工；一人可同時持有多個角色（權限聯集）。

## 5. 前端強制點

1. 全域 middleware：無 session → `/auth/login`（CRM）／`/auth/signin`（HUB）。
2. 頁面 `definePageMeta({ permission: 'students.view' })` → 無權限顯示 403 頁。
3. Sidebar 選單依權限過濾（無權限的模組整項隱藏）。
4. 元件級 `useCan()` composable + `<GCan permission="finance.void">` 包裝操作按鈕。
5. MockProvider 二次檢查（拒絕回 `FORBIDDEN`）—— 模擬未來 API 行為，避免「前端藏起來就算了」的假權限。

## 6. HUB 授權檢視（view-as）

1. 學生 A 在 HUB「我的 → 資料授權」輸入親友 email + 勾選範圍（訓練紀錄／合約／健康資料）→ 建立 `ShareGrant(pending)`。
2. 親友以自己 email 登入 HUB（無自己的學生資料也可，屬純檢視者），首頁與右上角頭像選單出現「切換檢視」。
3. 切換後全站進入唯讀模式：頂部顯示持續性 banner「正在檢視 {name} 的資料（唯讀）」，隱藏簽名／回饋／編輯入口，僅顯示被授權 scope 的區塊。
4. 學生 A 可隨時撤銷（`revoked` 即刻生效）。

## 7. Demo 帳號（seed 固定值）

| 平台 | Email | 密碼/OTP | 角色 |
|---|---|---|---|
| CRM | `owner@powerfit.demo` | `demo1234` | 負責人（org） |
| CRM | `manager.xinyi@powerfit.demo` | `demo1234` | 信義店店長 |
| CRM | `coach.alex@powerfit.demo` | `demo1234` | 教練（信義+大安）|
| CRM | `desk.amy@powerfit.demo` | `demo1234` | 信義店櫃檯 |
| HUB | `mia@student.demo` | OTP `123456` | 學生（聚光燈資料） |
| HUB | `mom@family.demo` | OTP `123456` | 被授權親友（可 view-as 小美） |
