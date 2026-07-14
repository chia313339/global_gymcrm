---
name: mock-data
description: 擴充或修改 GymCRM 的示範資料（@gymcrm/mock-data）：新實體 seed、調整 PowerFit 劇本、修不變量。任何 schema 變更後、或 demo 資料看起來不合理時觸發。
---

# 示範資料（Seed）維護

Seed 不是隨機填充物 —— 它是**投資人 demo 的劇本**。每筆資料都要能支撐 `docs/12-demo-script.md` 的某一步。

## 固定劇本（不可破壞的錨點）

- 租戶：沛力體能 PowerFit Studio（pro 方案）；3 分店：台北信義、台北大安、台中西屯。
- Demo 帳號與密碼/OTP：見 `docs/06-auth-rbac.md` §7（email 一字不差）。
- 聚光燈學生 **林小美 mia**：1 份 20 堂合約用了 12 堂（剩 8）、**2 筆完課未簽到**、下週有排課、有完整訓練紀錄與體測序列 —— HUB demo 全靠她。
- 劇本張力：台中西屯店逾期應收最多（績效 demo 的「問題分店」）；張艾力是課量王（教練排行 demo）。
- 「王小明」保留給 demo 現場新建，**絕不可**出現在 seed。

## 技術規則

1. 決定論：所有工廠用固定 PRNG seed；兩次生成 deep-equal（有測試擋）。日期以「相對 demo 基準日」生成（seed 載入時以當天為錨），確保任何時候 demo 都有「本週課表」「昨天完課」。
2. 不變量（G6 測試，新增實體時同步擴充）：
   - 全量通過 `@gymcrm/schemas` zod parse
   - Σ installments = price - discount（每份合約）
   - usedSessions = 該合約 completed（＋no_show 扣堂）數
   - 每個 demo 帳號存在且角色正確；每分店 ≥1 店長
   - 業務合理：無「completed 但時間在未來」、無「已簽名但未完課」
3. 量級參考：學生 45、合約 60（各狀態分布）、bookings ±3 週每天 6–12 筆、流水帳近 3 個月每月 80–120 筆。
4. `seedVersion` 遞增 → 使用者端 IndexedDB 自動重灌（改 seed 必 bump）。

## 修改流程

1. 改工廠/劇本 → `pnpm test --filter @gymcrm/mock-data` 綠。
2. 瀏覽器 `?demo=reset` 重灌 → 抽查儀表板/列表數字是否「像一家真的健身房」（月營收數十萬 TWD 量級、逾期率 5–15%）。
3. 若 demo 腳本步驟依賴的數字變了 → 同步更新 `docs/12-demo-script.md` 口播數字。
