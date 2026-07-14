# 03. API 契約與資料層

> 目的：讓 demo（mock）與未來後端（Cloud Run）共用同一份契約。頁面只認識 service 介面，不知道背後是誰。

## 1. Service 介面（`@gymcrm/api-client`）

每個 domain 一個 service，方法簽名以 TS 定義、輸出以 zod 驗證：

```ts
export interface ApiProvider {
  auth: AuthService;             // login, logout, me, otpRequest, otpVerify (HUB)
  orgs: OrgService;              // getCurrent, updateSettings, subscription
  branches: CrudService<Branch> & { listRooms; saveRooms };
  staff: CrudService<Staff> & { assignRoles; invite };
  roles: RoleService;            // list, save, permissionCatalog
  students: CrudService<Student> & { healthRecords; addHealthRecord; importCsv };
  contracts: CrudService<Contract> & {
    templates; saveTemplate;
    installments(contractId); payInstallment; waiveInstallment;
    uploadFile; };
  courseTypes: CrudService<CourseType>;
  bookings: CrudService<Booking> & {
    calendar(query: CalendarQuery): Promise<BookingEvent[]>;   // 行事曆專用扁平查詢
    move(id, startAt, endAt);                                  // 拖拉改期
    complete(id, opts?); markNoShow(id); cancel(id, reason); };
  training: TrainingService;     // byBooking, byStudent, save, exercises CRUD
  signatures: SignatureService;  // create(bookingId, imageBlob), byStudent, byContract
  finance: FinanceService;       // ledger list/create/void, categories, receivables(aging), reports(period)
  performance: PerformanceService; // orgSummary, byBranch, byCoach, drilldown — 口徑見 02 §9
  hub: HubService;               // HUB 專用視角：myDashboard, mySessions, myContracts, myCoaches, feedback, shareGrants, viewAs
  admin: AdminService;           // customFields, optionSets, importCsv(entity, file), auditLogs
  notifications: NotificationService;
  files: FileService;            // upload(kind, blob) → FileAsset, getUrl(id)
}
```

`CrudService<T>`：`list(query: ListQuery): Promise<Paged<T>>`、`get(id)`、`create(input)`、`update(id, patch)`、`archive(id)`（軟刪；**財務與簽名不可刪**）。

## 2. 通用查詢與回傳格式

```ts
ListQuery = { page?: number; pageSize?: number;        // 預設 1 / 20，上限 100
              sort?: string;                            // 'createdAt:desc'
              search?: string;                          // 關鍵字（name/email/no）
              filters?: Record<string, string|string[]>;// 欄位篩選，含 custom.*
              branchId?: string; dateFrom?; dateTo? }
Paged<T> = { data: T[]; meta: { page, pageSize, total } }
ApiError = { code: string; message: string;            // code 如 'CONTRACT_NO_SESSIONS_LEFT'
             details?: Record<string, string[]> }       // 欄位級錯誤（表單顯示）
```

錯誤碼是契約的一部分（i18n key `errors.{code}`），mock 與未來 API 必須丟同一組。核心錯誤碼：`UNAUTHORIZED`、`FORBIDDEN`、`NOT_FOUND`、`VALIDATION_FAILED`、`CONTRACT_NO_SESSIONS_LEFT`、`BOOKING_CONFLICT`、`BOOKING_CANCEL_WINDOW_PASSED`、`FILE_TOO_LARGE`、`CSV_INVALID`、`ALREADY_SIGNED`。

## 3. MockProvider 行為規格

- **持久化**：IndexedDB（`idb` 套件），DB 名 `gymcrm-demo-v{seedVersion}`；首次載入寫入 seed，之後讀寫都在 IndexedDB → 重新整理資料仍在，demo 中途改的資料會留著。
- **重置**：`?demo=reset` query 或管理後台「重置示範資料」→ 清 DB 重灌 seed。
- **延遲**：每次呼叫隨機 150–400ms（`NUXT_PUBLIC_DEMO_MODE=1` 時可在 demo 面板調 0）。
- **錯誤注入**：demo 面板可開「模擬失敗」展示錯誤 UI。
- **權限與資料範圍**：mock 內同樣執行 [06-auth-rbac.md](06-auth-rbac.md) 的 scope 過濾（店長只看得到自己分店），這是 demo 說服力的關鍵。
- **業務規則在 provider 層執行**（扣堂、衝突檢查、狀態機、5MB 檔案限制），不寫在頁面 —— 未來這些規則平移到 API。

## 4. REST 對應（M7 實作，現在即凍結風格）

`https://api.{env}.gymcrm.app/v1`，資源型 REST：

| Service 方法 | HTTP |
|---|---|
| students.list | `GET /v1/students?page=&search=&filters[status]=` |
| students.create | `POST /v1/students` |
| bookings.calendar | `GET /v1/bookings/calendar?from=&to=&branchId=&coachId=` |
| bookings.complete | `POST /v1/bookings/{id}/complete` |
| finance.receivables | `GET /v1/finance/receivables?aging=1` |
| signatures.create | `POST /v1/bookings/{id}/signature`（multipart） |
| hub.* | `GET /v1/hub/...`（以學生 token 的身分視角） |

- 認證：`Authorization: Bearer <Identity Platform ID token>`；custom claims 帶 `orgId`、`staffId|studentId`、roles。
- OpenAPI 由 zod schema 產生（`zod-to-openapi`，M7），client 不手寫型別。
- 冪等：金流相關 POST 支援 `Idempotency-Key` header（M7）。

## 5. 契約測試（防止 mock 與真後端漂移）

`packages/api-client/tests/contract/*.spec.ts` 對「任一 provider」跑同一組行為測試（建合約→排課→完課→扣堂→簽名→收款→績效數字正確）。demo 期跑 MockProvider；M7 後同一套加跑 HttpProvider（指向 dev API）。CI 必跑（見 09）。
