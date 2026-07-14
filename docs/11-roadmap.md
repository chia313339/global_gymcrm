# 11. 里程碑路線圖

> 任務明細見 `tasks/M*.md`；狀態看 `tasks/BOARD.md`。每個里程碑都有「出口條件」＝可對外展示的東西，確保任何時點都能 demo 局部成果。

## 總覽

```mermaid
graph LR
    M0[M0 骨架] --> M1[M1 地基]
    M1 --> M2[M2 人員與後台]
    M2 --> M3[M3 合約與財務]
    M2 --> M4[M4 預約與訓練]
    M3 --> M4
    M4 --> M5[M5 HUB]
    M5 --> M6[M6 Demo 打磨]
    M6 -.投資人 Demo 🎯.-> M7[M7 後端接軌]
```

| 里程碑 | 內容 | 卡數 | 出口條件（可展示） |
|---|---|---|---|
| **M0 骨架** | monorepo、雙 app 跑起來、CI 綠燈 | 7 | `pnpm dev:crm / dev:hub` 可開；PR 觸發 CI 全綠 |
| **M1 地基** | i18n 8 語系、schemas、mock 引擎、auth、RBAC、UI kit、雙 app shell | 10 | 四種角色可登入 CRM 看到不同選單；HUB OTP 可登入；語言可切換 |
| **M2 人員與後台** | 分店/學生/員工/個人檔案＋管理後台（角色、欄位、選項、匯入） | 12 | 現場示範「加自訂欄位→表單即生效」「CSV 匯入 20 筆學生」 |
| **M3 合約與財務** | 合約範本與 Wizard、分期、流水帳、應收、報表、儀表板 v1 | 11 | 建合約→收分期款→應收/儀表板連動 |
| **M4 預約與訓練** | 行事曆拖拉排課、完課扣堂、訓練紀錄、績效、儀表板 v2 | 11 | 拖拉排課→完課→堂數/績效即時反映 |
| **M5 HUB** | 學生端全功能＋手寫簽到＋CRM 簽到檢視＋資料授權 | 10 | **完整閉環**：CRM 完課→HUB 簽名→CRM 看到簽名 |
| **M6 Demo 打磨** | seed 劇本 v2、空/錯誤態、RWD 掃描、8 語系全量、部署、demo e2e | 8 | 15 分鐘 demo 腳本全程走通＋（可選）dev 網址可分享 |
| **M7 後端接軌** | Terraform、Identity Platform、Nitro API、Cloud SQL、GCS、綠界 webhook | 9 | `API_MODE=http` 下契約測試綠燈，頁面零改動 |

## 建議節奏

- M0–M1 是地基，**不可壓縮品質**（後面每張卡都踩在上面）；M2 起可視 demo 日期做 P0/P1 取捨（P1 卡列於 BOARD backlog：站內通知、稽核紀錄、日結、體測趨勢 HUB 版、登入裝置紀錄等）。
- 投資人 demo 的最小充分集合＝M0–M6 全部 P0 卡。
- M7 不影響 demo，但架構（api-client 抽象、zod schema、REST 風格凍結）已在 M1 為它鋪好路 —— 對投資人的「技術可延續性」答辯點。

## Demo 之後（M8+ 展望，僅記方向）

staging/prod 環境與資安強化（IAM/備份/監控/GDPR-個資）、正式 OTP 發信、推播通知（課前提醒）、報表訂閱寄送、多租戶 onboarding 自助流程、綠界訂閱全自動開通、行動 App 殼（Capacitor 評估）。
