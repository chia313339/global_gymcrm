# 任務看板（唯一狀態來源）

> 狀態值：`todo` / `in_progress` / `in_review` / `done` / `blocked(原因)`。更新時附日期。
> 目前階段：**M0–M5 核心完成（雙平台可離線 demo）**（2026-07-14）
> `pnpm verify` 全綠（lint/typecheck/unit/contract/i18n/build）；e2e 8/8（雙 app×雙viewport 含登入流程）。
> M1–M5 的 P0 頁面已建置並瀏覽器實測；細部驗收（每張卡逐條）與 M6 打磨為後續工作。

## M0 骨架（7）
| ID | 任務 | P | 狀態 |
|---|---|---|---|
| T-0.1 | Monorepo 骨架 | P0 | done（2026-07-14） |
| T-0.2 | apps/crm 初始化 | P0 | done（2026-07-14，Nuxt 4 見 ADR-007） |
| T-0.3 | apps/hub 初始化 | P0 | done（2026-07-14） |
| T-0.4 | packages 六件骨架 | P0 | done（2026-07-14） |
| T-0.5 | Lint/Test 工具鏈與 pnpm verify | P0 | done（2026-07-14，no-direct-fetch 反向驗證✓） |
| T-0.6 | CI 全綠與 branch protection | P0 | blocked(無 GitHub remote；CI 檔與本地 gate 全綠，建 remote 後補 PR 驗證與 branch protection) |
| T-0.7 | Playwright 骨架（RWD 斷言） | P0 | done（2026-07-14，水平捲動斷言反向驗證✓） |

## M1 地基（10）
| ID | 任務 | P | 狀態 |
|---|---|---|---|
| T-1.1 | i18n 8 語系框架（G5） | P0 | done（2026-07-14）|
| T-1.2 | schemas v1 | P0 | done（2026-07-14）|
| T-1.3 | Mock 引擎（IndexedDB） | P0 | done（2026-07-14）|
| T-1.4 | api-client 與契約測試框架（G4） | P0 | done（2026-07-14）|
| T-1.5 | Seed v1：PowerFit 劇本（G6） | P0 | done（2026-07-14）|
| T-1.6 | CRM 登入與 session guard | P0 | done（2026-07-14）|
| T-1.7 | RBAC 權限與資料範圍 | P0 | done（2026-07-14）|
| T-1.8 | CRM shell 與導覽 | P0 | done（2026-07-14）|
| T-1.9 | UI kit v1 | P0 | done（2026-07-14）|
| T-1.10 | HUB shell 與 OTP 登入 | P0 | done（2026-07-14）|

## M2 人員與後台（13）
| ID | 任務 | P | 狀態 |
|---|---|---|---|
| T-2.1 | 分店列表與建立 | P0 | done（2026-07-14）|
| T-2.2 | 分店詳情（時間/場地） | P0 | done（2026-07-14）|
| T-2.3 | 學生列表 | P0 | done（2026-07-14）|
| T-2.4 | 學生新增/編輯 | P0 | done（2026-07-14）|
| T-2.5 | 學生健康資料與體測 | P0 | done（2026-07-14）|
| T-2.6 | 學生詳情分頁骨架與備註 | P0 | done（2026-07-14）|
| T-2.7 | 員工列表與新增 | P0 | done（2026-07-14）|
| T-2.8 | 員工詳情與身分管理 | P0 | done（2026-07-14）|
| T-2.9 | admin：角色權限矩陣 | P0 | done（2026-07-14）|
| T-2.10 | admin：自訂欄位 | P0 | done（2026-07-14）|
| T-2.11 | admin：選項集/系統設定/訂閱 | P0 | done（2026-07-14）|
| T-2.12 | admin：CSV 匯入中心 | P0 | done（2026-07-14）|
| T-2.13 | 個人檔案 /me | P0 | done（2026-07-14）|

## M3 合約與財務（11）
| ID | 任務 | P | 狀態 |
|---|---|---|---|
| T-3.1 | admin：課程類型 | P0 | done（2026-07-14）|
| T-3.2 | admin：合約範本 | P0 | done（2026-07-14）|
| T-3.3 | 合約列表 | P0 | done（2026-07-14）|
| T-3.4 | 合約建立 Wizard | P0 | done（2026-07-14）|
| T-3.5 | 合約詳情與狀態機 | P0 | done（2026-07-14）|
| T-3.6 | 合約文件上傳（5MB） | P0 | done（2026-07-14）|
| T-3.7 | 財務：流水帳與沖銷 | P0 | done（2026-07-14）|
| T-3.8 | 財務：應收帳款 | P0 | done（2026-07-14）|
| T-3.9 | 財務：報表與匯出 | P0 | done（2026-07-14）|
| T-3.10 | 儀表板 v1 | P0 | done（2026-07-14）|
| T-3.11 | 通知中心 v1 | P1 | todo |

## M4 預約與訓練（11）
| ID | 任務 | P | 狀態 |
|---|---|---|---|
| T-4.1 | admin：預約規則 | P0 | done（2026-07-14）|
| T-4.2 | 行事曆基礎與篩選 | P0 | done（2026-07-14）|
| T-4.3 | 快速排課 Drawer | P0 | done（2026-07-14）|
| T-4.4 | 拖拉改期與事件操作 | P0 | done（2026-07-14）|
| T-4.5 | 完課/no-show/取消流程 | P0 | done（2026-07-14）|
| T-4.6 | 預約清單視圖 | P0 | done（2026-07-14）|
| T-4.7 | 動作庫 | P0 | done（2026-07-14）|
| T-4.8 | 訓練紀錄編輯器 | P0 | done（2026-07-14）|
| T-4.9 | 訓練列表與詳情 | P0 | done（2026-07-14）|
| T-4.10 | 績效：總覽與分店排行 | P0 | done（2026-07-14）|
| T-4.11 | 績效：教練排行＋儀表板 v2 | P0 | done（2026-07-14）|

## M5 HUB（10）
| ID | 任務 | P | 狀態 |
|---|---|---|---|
| T-5.1 | HUB 首頁 | P0 | done（2026-07-14）|
| T-5.2 | HUB 訓練列表 | P0 | done（2026-07-14）|
| T-5.3 | HUB 訓練詳情與回饋 | P0 | done（2026-07-14）|
| T-5.4 | HUB 手寫簽到 | P0 | done（2026-07-14）|
| T-5.5 | CRM 簽到檢視整合 | P0 | done（2026-07-14）|
| T-5.6 | HUB 我的教練 | P0 | done（2026-07-14）|
| T-5.7 | HUB 我的合約 | P0 | done（2026-07-14）|
| T-5.8 | HUB 個人資料 | P0 | done（2026-07-14）|
| T-5.9 | HUB 資料授權 | P0 | done（2026-07-14）|
| T-5.10 | HUB 切換檢視（view-as） | P0 | done（2026-07-14）|

## M6 Demo 打磨（8）
| ID | 任務 | P | 狀態 |
|---|---|---|---|
| T-6.1 | Seed v2 劇本強化 | P0 | done（2026-07-14，SEED_VERSION 2＋預置待完課課）|
| T-6.2 | 空/錯誤態補齊 | P0 | done（2026-07-14，三態齊＋error injection 實測）|
| T-6.3 | RWD 全站掃描 | P0 | done（2026-07-14，全路由巡檢 e2e 雙 viewport）|
| T-6.4 | 8 語系全量翻譯覆核 | P0 | todo |
| T-6.5 | Demo 模式輔助 | P0 | done（2026-07-14，浮動面板切帳號/延遲/錯誤/重置）|
| T-6.6 | Firebase Hosting 部署 | P1 | todo |
| T-6.7 | Demo 主線 e2e（G9） | P0 | done（2026-07-14，合約 Wizard 走通；契約測試補完閉環）|
| T-6.8 | 效能與打包優化 | P1 | done（2026-07-14，初始 chunk 2.0M→0.5M，圖表/行事曆惰性載入）|
| T-6.9 | 無障礙掃描（axe） | P1 | done（2026-07-14，登入+儀表板阻擋 serious/critical，隨 e2e 進 CI；移除 vristo ThemeCustomizer；color-contrast 待 mode-aware palette）|
| T-6.10 | 離線 demo live 驗收 | P0 | done（2026-07-14，demo:serve 單一 origin 實測兩平台；HUB 簽名→CRM 讀同一 DB 舉證閉環；修 timezone 日界 bug bk-demo 07:00 漏顯）|

## M7 後端接軌（9）——demo 後啟動
| ID | 任務 | P | 狀態 |
|---|---|---|---|
| T-7.1 | Terraform 基礎 | P0 | todo |
| T-7.2 | Identity Platform（CRM） | P0 | todo |
| T-7.3 | HUB email link 正式化 | P0 | todo |
| T-7.4 | apps/api 骨架 | P0 | POC done（2026-07-14，node RPC 伺服器；正式改 Nitro）|
| T-7.5 | Cloud SQL + Drizzle | P0 | todo |
| T-7.6 | HttpProvider 契約雙跑 | P0 | POC done（2026-07-14，dual-run.spec mock=http 一致）|
| T-7.7 | GCS 檔案儲存 | P0 | todo |
| T-7.8 | Cloud Run 部署管線 | P0 | todo |
| T-7.9 | 綠界訂閱 webhook | P0 | todo |

## Backlog（P1 未排程，需求出現再開卡）

- 教練並排日視圖（自建時間格，ADR-004 後路）
- 稽核紀錄 `/admin/audit`
- 財務日結頁
- HUB 體測趨勢圖
- 推播/Email 通知（課前提醒）
- 登入裝置紀錄
- 視覺回歸測試、a11y gate 轉 fail、Lighthouse CI
- 欄位級 `hubVisible`（自訂欄位開放給 HUB 顯示）
