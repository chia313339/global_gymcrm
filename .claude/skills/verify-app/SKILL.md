---
name: verify-app
description: 用內建瀏覽器實測 GymCRM 頁面變更：雙 app、雙視口（375px/1280px）、console 乾淨、流程可走通。任何動到頁面的任務在完成前必跑；使用者說「驗證一下」「開起來看看」時觸發。
---

# 瀏覽器實測驗證

> 原則：測試綠 ≠ 能看。demo 產品的每個頁面變更都要親眼在瀏覽器看過、點過。

## 啟動

1. 用 `preview_start` 啟 dev server（launch.json 名稱：`crm` → port 3000、`hub` → port 3001；首次使用時建立 .claude/launch.json）。
2. `NUXT_PUBLIC_DEMO_MODE=1`（一鍵登入/OTP 提示可用）。

## 驗證矩陣（本次變更涉及的 app × 兩檔視口）

| 視口 | resize_window | 檢查 |
|---|---|---|
| 桌面 1280×800 | preset desktop | 版面、hover、表格完整欄位 |
| 手機 375×812 | width 375 height 812 | 無水平捲動、觸控目標、抽屜/卡片模式 |

每一檔都做：
1. **登入**：用該流程對應角色的 demo 帳號（權限差異是規格的一部分，別全用 owner 測）。
2. **走流程**：把任務卡驗收條件的操作實際做一遍（新增→列表出現→編輯→詳情正確）。
3. **看三態**：demo 面板開「模擬錯誤」看錯誤態；空篩選結果看空狀態。
4. **console**：`read_console_messages onlyErrors` 必須零錯誤（warning 記錄評估）。
5. **截圖**：關鍵畫面各一張（PR 模板要用）；HUB 一律附 375px 圖。
6. 動到深色模式敏感元件（圖表/徽章/行事曆）→ 切深色再掃一眼。

## 常見漏抓（優先檢查）

- 表格在 375px 撐破容器（要 overflow-x-auto，body 不得橫捲）。
- Drawer 在手機高度不足時按鈕被鍵盤蓋住。
- i18n 切到 th/vi 長字爆按鈕。
- 重新整理後狀態遺失（IndexedDB/持久化沒接到）。
- 直接輸入深層 URL（未登入/無權限）沒被 guard 攔。

## 報告

回報格式：每條驗收條件 ✅/❌＋一句驗證方式；❌ 的附截圖與 console 錯誤，修完重測該條。
