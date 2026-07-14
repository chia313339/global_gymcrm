---
name: demo-prep
description: 投資人 demo 前的準備與彩排檢查：重置資料、走一遍 16 步腳本、確認備援。使用者說「準備 demo」「明天要 demo」「彩排」時觸發。
---

# Demo 前準備（約 20 分鐘）

## 1. 環境健檢

1. `git status` 乾淨、位於 main 最新；`pnpm verify:full` 全綠（含 demo-path e2e = G9）。
2. 兩個 app `generate` 成功；若走部署網址，確認 deploy-dev 最新且可開。
3. 準備兩個瀏覽器視窗：A = CRM 1280px；B = HUB（DevTools iPhone 375px 模擬）。皆先登出、清 storage。

## 2. 資料重置

1. CRM 管理後台「重置示範資料」或 `?demo=reset` → 確認 seedVersion 最新。
2. 抽查腳本錨點（docs/12 + mock-data skill 劇本）：
   - 儀表板：未收帳款紅字、待辦有「完課未簽到」與「逾期應收」
   - mia：2 筆待簽到、剩 8 堂、下週有課
   - 績效分店排行：台中西屯逾期最多
   - demo 面板延遲設定調回預設（不要留上次調 0 的狀態）

## 3. 彩排（照 docs/12-demo-script.md 逐步）

- 16 步實際走一遍，**計時**（目標 ≤15 分鐘）；每步的口播數字與畫面一致才算過。
- 特別彩排兩個 live 環節（最容易翻車）：後台新增自訂欄位→學生表單即現；HUB 手寫簽名→CRM 檢視。
- 語言切換段：zh-TW→en→ja 各停 3 秒確認無缺字爆版。
- 走完再重置一次資料，讓正式 demo 從乾淨劇本開始。

## 4. 備援確認

- 本機版可離線跑（純靜態+mock）：網路死掉的 Plan B。
- 「重置示範資料」入口記在心裡（30 秒復原）。
- Q&A 預案讀一遍（docs/12 §備援與 Q&A）。

## 5. 產出

回報 checklist 結果（✅/❌ 逐項）＋彩排用時＋發現的問題與修復。發現 blocking 問題→ 立即修＋重跑 G9，不留到 demo 當天。
