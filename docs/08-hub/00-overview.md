# HUB 功能總覽

> 使用者：學生本人與被授權親友（2C）。**手機優先**設計，PC 以置中窄版呈現。Email OTP 登入。

## 定位
HUB 不是縮小版 CRM，是學生的「健身陪伴 App」：提醒上課、**完課簽名**（舉證核心）、看訓練成果、認識教練。介面極簡、大字級、卡片式、觸控目標 ≥44px。

## 資訊架構

```
/auth/signin          Email → OTP 驗證（無 session 一律導向此頁）
────────── 底部 Tab（登入後）──────────
/            首頁     下一堂課、待簽到提醒、剩餘堂數、週曆
/training    訓練     行事曆/清單切換、訓練詳情、回饋評價
/coaches     教練     我的教練卡片、教練檔案、我的合約
/me          我的     個人資料、資料授權、語言、登出
────────── 非 Tab 頁 ──────────
/sessions/[id]/sign   手寫簽名頁（從待簽到進入）
/training/[id]        訓練詳情＋回饋
/coaches/[id]         教練檔案
/contracts/[id]       合約詳情（唯讀）
```

| 文件 | 內容 |
|---|---|
| [01-home.md](01-home.md) | 登入（OTP）＋首頁 |
| [02-training.md](02-training.md) | 訓練檢視、回饋、**手寫簽到** |
| [03-coach-contracts.md](03-coach-contracts.md) | 我的教練＋我的合約 |
| [04-me-sharing.md](04-me-sharing.md) | 個人資料＋資料授權（view-as） |

## 全域規範
- Layout `mobile.vue`：頂部 header（logo/頁標題＋右上頭像選單）＋內容區＋底部 Tab bar（safe-area padding）。
- 桌面：內容 `max-w-md` 置中、淺灰背景（手機殼感）。
- 頭像選單：切換檢視（有被授權資料時）、語言、深色模式、登出。
- 資料來源：`api-client.hub.*`（學生視角 service）；view-as 時全站唯讀。
- 深色模式支援；多語 8 語系同 CRM。
- 所有頁面必須通過 375px 實機比例瀏覽器驗證（Playwright mobile project）。
