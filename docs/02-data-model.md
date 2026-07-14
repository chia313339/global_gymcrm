# 02. 資料模型

> 唯一真相來源是 `packages/schemas` 的 zod schema（T-1.2 起建立）；本文件是其設計藍圖。
> 慣例：所有實體含 `id`（uuid v7 字串）、`orgId`（租戶隔離）、`createdAt/updatedAt`（ISO UTC）、`createdBy`。以下省略不重複列出。
> 「🔒」= 系統固定欄位，管理後台不可刪除／改型別（可改顯示名稱）。

## 1. ER 總覽

```mermaid
erDiagram
    Org ||--o{ Branch : has
    Org ||--|| Subscription : has
    Branch ||--o{ RoomResource : has
    Org ||--o{ Staff : employs
    Staff ||--o{ RoleAssignment : holds
    Role ||--o{ RoleAssignment : grants
    Org ||--o{ Student : serves
    Student ||--o{ HealthRecord : measures
    Student ||--o{ Contract : signs
    Contract ||--o{ Installment : "pays by"
    Contract }o--|| CourseType : of
    Contract ||--o{ Booking : consumes
    Booking ||--o| TrainingRecord : produces
    Booking ||--o| SignatureRecord : "signed by"
    Staff ||--o{ Booking : coaches
    Contract ||--o{ FileAsset : attaches
    Installment ||--o| LedgerEntry : "settled by"
    Org ||--o{ LedgerEntry : records
    Org ||--o{ CustomFieldDef : defines
    Org ||--o{ OptionSet : defines
    Student ||--o{ ShareGrant : shares
```

## 2. 租戶與組織

### Org（企業／租戶）
| 欄位 | 型別 | 說明 |
|---|---|---|
| name 🔒 | string | 企業名稱 |
| logoAssetId | string? | logo |
| timezone | string | 預設 `Asia/Taipei` |
| currency | string | 預設 `TWD` |
| defaultLocale | LocaleCode | 預設 `zh-TW` |
| settings | OrgSettings | 見下 |

`OrgSettings`：`bookingCancelHours`（取消時限，預設 8）、`noShowDeduct`（no-show 是否扣堂，預設 true）、`lowSessionThreshold`（剩餘堂數提醒門檻，預設 3）、`contractExpiryAlertDays`（預設 30）、`unsignedAlertHours`（完課未簽提醒，預設 24）。

### Subscription（訂閱狀態，唯讀鏡像）
`plan`（trial/basic/pro）、`status`（active/expired/cancelled）、`validUntil`、`limits {branches, staff, students}`。由官網金流（綠界）透過 webhook 更新（M7）；demo seed 為 pro。

### Branch（分店）
| 欄位 | 型別 | 說明 |
|---|---|---|
| name 🔒 | string | 分店名 |
| code | string | 短代碼（報表用） |
| managerStaffIds 🔒 | string[] | 店長（**建立分店者預設為店長**，可多位） |
| phone / address | string? | |
| businessHours | WeekHours | 每週七天 open/close 區間（可多段） |
| active | boolean | 停用分店保留歷史資料 |
| custom | Record<string, unknown> | 自訂欄位值 |

### RoomResource(場地/教室)
`branchId`、`name`（如「重訓區A」「一對一教室2」）、`capacity`、`color`、`active`。預約可選填場地。

## 3. 人員

### Staff（員工；即 CRM 使用者）
| 欄位 | 型別 | 說明 |
|---|---|---|
| name 🔒 | string | |
| email 🔒 | string(unique/org) | 登入帳號，**必填不可刪** |
| phone | string? | |
| status 🔒 | `active/invited/suspended/left` | |
| avatarAssetId | string? | |
| coachProfile | CoachProfile? | 任何員工皆可建立（都可能兼教練） |
| custom | Record | 自訂欄位值 |

`CoachProfile`（HUB「我的教練」顯示）：`bio`、`specialties: string[]`、`certifications: {name, issuer, year}[]`、`experienceYears`、`photoAssetIds: string[]`（**最多 5 張**）、`socialLinks {instagram?, line?, facebook?}`、`published: boolean`。

### Role（身分）與 RoleAssignment
- `Role`：`key`、`name`、`system: boolean`、`permissions: PermissionKey[]`。系統預設四種（owner／branch_manager／coach／front_desk）不可刪，權限可微調（owner 除外）；管理後台可另建自訂身分。
- `RoleAssignment`：`staffId`、`roleKey`、`scope: 'org' | 'branch'`、`branchId?`。**一人可多身分多分店**（例：大安店教練＋信義店店長）。
- Permission catalog 見 [06-auth-rbac.md](06-auth-rbac.md)。

## 4. 學生

### Student
| 欄位 | 型別 | 說明 |
|---|---|---|
| name 🔒 | string | |
| email 🔒 | string(unique/org) | HUB 登入識別，**必填不可刪** |
| phone | string? | |
| gender / birthday | enum? / date? | |
| primaryBranchId 🔒 | string | 主分店 |
| status 🔒 | `trial/active/paused/churned` | 可手動改，也由系統依合約/上課推導建議 |
| tags | string[] | 自由標籤（篩選用） |
| coachIds | string[] | 目前配對教練（由有效合約推導＋可手動） |
| healthProfile | HealthProfile | 見下 |
| hubStatus | `not_invited/invited/activated` | HUB 開通狀態 |
| note | text? | 內部備註 |
| custom | Record | 自訂欄位值 |

`HealthProfile`：`goals: string[]`（增肌/減脂/體態/復健…選單可自訂）、`injuries: {part, description, since}[]`、`conditions: string[]`（病史）、`emergencyContact {name, phone, relation}`、`trainingNotes`（教練注意事項）。

### HealthRecord（體測紀錄，時間序列）
`studentId`、`date`、`heightCm?`、`weightKg?`、`bodyFatPct?`、`muscleKg?`、`visceralFat?`、`bmi`（衍生）、`note`、`measuredBy`。趨勢圖表資料來源（CRM 健康資料頁、HUB P1）。

## 5. 合約與課程

### CourseType（課程類型，管理後台維護）
`name`、`durationMin`（預設 60）、`sessionCost`（每次完課扣堂數，預設 1）、`color`（行事曆顯示）、`branchIds?`（限定分店，空=全部）、`active`。seed：一對一私教／二對一私教／團體課／體驗課(sessionCost 0)。

### ContractTemplate（合約範本，管理後台維護）
`name`、`courseTypeIds`、`fieldRequirements: {fieldKey, required, visible}[]`（控制合約表單哪些欄位必填）、`defaultInstallments: number`、`termsText`（條款，quill rich text）、`active`。

### Contract（合約）
| 欄位 | 型別 | 說明 |
|---|---|---|
| no 🔒 | string | 合約編號 `C-{yyyy}{seq}`，自動 |
| studentId 🔒 | string | |
| branchId 🔒 | string | 履約分店 |
| courseTypeId 🔒 | string | |
| coachId | string? | 主責教練 |
| totalSessions 🔒 | int | 購買堂數 |
| bonusSessions | int | 贈堂 |
| usedSessions | int(衍生) | = 已完課(含 no-show 扣堂)加總 |
| price 🔒 | int | 總價 TWD |
| discount | int | 折讓 |
| signedAt / startDate 🔒 / endDate | date | endDate 空 = 不限期 |
| status 🔒 | `draft/active/completed/terminated/expired` | 流轉規則見 07-crm/05 |
| fileAssetIds | string[] | 合約掃描檔等（**單檔 ≤5MB**） |
| note | text? | |
| custom | Record | 自訂欄位值（依 ContractTemplate 呈現） |

### Installment（分期應收）
`contractId`、`seq`、`dueDate`、`amount`、`status: pending/paid/waived`（`overdue` 由 dueDate 衍生，不落庫）、`paidAt?`、`ledgerEntryId?`（收款時自動建立流水帳並回填）、`note`。

## 6. 預約與訓練

### Booking（預約課程；行事曆事件）
| 欄位 | 型別 | 說明 |
|---|---|---|
| branchId 🔒 / coachId 🔒 / studentIds 🔒 | string / string / string[] | 團課可多學生 |
| contractId | string? | 扣堂來源；體驗課可無合約 |
| courseTypeId 🔒 | string | |
| roomResourceId | string? | 場地 |
| startAt 🔒 / endAt 🔒 | datetime | |
| status 🔒 | `scheduled/completed/no_show/cancelled` | 狀態機見 07-crm/07 |
| completedAt / cancelledAt / cancelReason | | |
| deducted | boolean | 本次是否已扣堂（completed=true；no_show 依 org 設定） |
| trainingRecordId | string? | 完課後建立 |
| signatureId | string? | 學生簽名後回填 |
| recurrence | RRule-lite? | 每週重複（產生實體 bookings，非虛擬） |

### Exercise（動作庫）
`name`、`nameI18n?`、`category: strength/cardio/stretch/functional`、`muscleGroups: string[]`（胸/背/腿/肩/核心…）、`equipment?`、`system: boolean`（內建 ~60 個常用動作 seed）、`active`。org 可自建。

### TrainingRecord（訓練紀錄，主流健身 App 結構）
```ts
{
  bookingId, studentId, coachId, date,
  items: [{                       // 依序的訓練項目
    exerciseId, order,
    type: 'strength' | 'cardio' | 'stretch',
    sets?: [{ setNo, reps, weightKg, rpe?, restSec?, note? }],   // strength
    cardio?: { durationMin, distanceKm?, level? },               // cardio
  }],
  coachNote?: string,             // 教練評語（學生可見）
  internalNote?: string,          // 內部備註（學生不可見）
  studentFeedback?: {             // 學生在 HUB 填寫
    rating: 1|2|3|4|5, comment?, soreness?: 1..5, submittedAt
  }
}
```

### SignatureRecord（上課簽名存證）
`bookingId`、`studentId`、`imageAssetId`（簽名 PNG）、`signedAt`、`device`（UA 摘要）、`hash`（影像 SHA-256，未來防篡改佐證）。**不可刪除、不可覆寫**（補簽產生新紀錄）。

## 7. 財務

### LedgerCategory（帳目類別，管理後台維護）
`name`、`kind: income/expense`、`system: boolean`（內建：課程收款/商品/場租/薪資/水電/雜支…）、`active`。

### LedgerEntry（流水帳；會計核銷輔助）
| 欄位 | 型別 | 說明 |
|---|---|---|
| no 🔒 | string | `L-{yyyyMM}{seq}` |
| branchId 🔒 | string | |
| date 🔒 | date | 交易日 |
| kind 🔒 | `income/expense` | |
| categoryId 🔒 | string | |
| amount 🔒 | int(>0) | |
| paymentMethod | `cash/transfer/card/ecpay/other`（OptionSet 可擴充） | |
| studentId / contractId / installmentId | string? | 關聯（收學費時自動帶入） |
| note / refNo | string? | 摘要／外部單號 |
| status 🔒 | `normal/voided` | **只沖銷不刪除**（會計原則）：voidedAt/voidedBy/voidReason |

## 8. 平台設定（SaaS 泛用性核心）

### CustomFieldDef（自訂欄位定義）
`entity: 'student'|'staff'|'contract'|'booking'`、`key`（機器名，建立後不可改）、`label`（string，可另提供 labelI18n）、`type: text/textarea/number/date/select/multiselect/boolean/file`、`optionSetId?`（select 類必填）、`required`、`order`、`active`、`system: boolean`。
- 系統固定欄位（🔒者）也以 `system: true` 出現在後台清單，僅可改 label 與順序，**不可停用／刪除／改型別**。
- 值一律存在宿主實體的 `custom` map；表單由 FormBuilder 依定義動態渲染；CSV 匯入同步支援。

### OptionSet（選項集）
`key`（如 `payment_methods`、`student_goals`、`referral_sources`）、`values: [{value, label, color?, order, active}]`、`system`。select/multiselect 欄位與各模組下拉共用此機制。

### ShareGrant（HUB 資料授權）
`ownerStudentId`、`granteeEmail`、`scopes: ('training'|'contracts'|'health')[]`、`status: pending/active/revoked`、`respondedAt?`。被授權者以自己 email 登入 HUB 後，右上角頭像選單可切換檢視（唯讀）。

### Notification（站內通知）
`userType: staff/student`、`userId`、`type`（booking_reminder/unsigned_session/installment_overdue/contract_expiring/low_sessions/feedback_received…）、`title/body/link`、`readAt?`。

### AuditLog（稽核紀錄，P1）
`actorId`、`action`、`entity/entityId`、`diff(JSON)`、`at`。管理後台唯讀查詢。

### FileAsset（檔案）
`kind: contract_doc/signature/avatar/profile_photo/receipt/org_logo`、`name/mime/size`、`storageRef`（demo: `idb://{id}`；M7: `gs://bucket/path`）。限制：contract_doc ≤ **5MB**（pdf/jpg/png）；photo/avatar ≤ 2MB；signature PNG ≤ 500KB。

## 9. 衍生指標定義（績效／儀表板統一口徑）

| 指標 | 定義 |
|---|---|
| 完課堂數 | Booking status=completed（期間內 completedAt） |
| 授課時數 | Σ completed 的 (endAt-startAt) |
| 新簽合約數/金額 | Contract signedAt 於期間內、status≠draft，金額= price-discount |
| 營收 | LedgerEntry kind=income、status=normal 之 Σamount（**收現制**） |
| 未收帳款 AR | Installment status=pending 之 Σamount；逾期= dueDate<today |
| No-show 率 | no_show / (completed+no_show) |
| 出席率 | completed / (completed+no_show+cancelled) |
| 滿意度 | avg(studentFeedback.rating) |
| 學生流失預警 | active 學生 30 天無 completed booking |

> 這些定義是 mock provider 的 selector 與未來 API 聚合端點的**共同規格**，不得各自實作口徑。
