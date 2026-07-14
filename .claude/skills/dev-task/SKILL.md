---
name: dev-task
description: 依 GymCRM 任務板執行一張開發任務卡的完整生命週期（讀卡→分支→實作→門檻→自評→PR→更新看板）。使用者說「執行下一個任務」「執行 T-x.y」「繼續開發」時觸發。
---

# 執行一張任務卡

## 1. 選卡

1. 讀 `tasks/BOARD.md`：使用者指定卡號則用之；否則取**第一張** `todo` 且依賴全 `done` 的卡（依 M0→M7 順序）。
2. 讀對應 `tasks/M*.md` 的任務卡全文＋卡上「規格」欄連結的 docs 章節。
3. 把 BOARD 該卡狀態改為 `in_progress（YYYY-MM-DD）`。
4. 有 `blocked` 卡擋路或依賴未完成 → 停下向使用者回報，不要跳做後面的卡。

## 2. 開發

1. 開分支：`feat/T-X.Y-slug`（從最新 main）。
2. 實作時遵守 `CLAUDE.md` 硬規則（api-client、@gymcrm/ui、i18n、權限、mock 業務規則入 provider）。
3. 邊做邊配套，**不留到最後**：
   - 動 schema → 同步 `@gymcrm/schemas` 測試＋seed（用 `mock-data` skill）＋契約測試。
   - 動 UI 文案 → 先寫 zh-TW，收尾跑 `i18n-sync` skill 補 7 語系。
   - 卡上標 `[E2E]` 的驗收條目 → 寫 `e2e/specs/T-X.Y-*.spec.ts`。

## 3. 驗證（缺一不可）

1. `pnpm verify`（G1–G7 本地鏡像）全綠。
2. 動到頁面：跑 `verify-app` skill —— 瀏覽器 375px＋1280px 實測該卡流程、無 console error、截圖留存。
3. 對卡上驗收條件**逐條**驗證並記錄結果（之後貼 PR）。

## 4. 自評與 PR

1. 跑 `/code-review` 修掉確認的問題。
2. commit（`feat(scope): T-X.Y 標題`）；如使用者要求推送則發 PR：模板逐欄填齊（截圖、逐條驗收結果、Review 重點）。
3. BOARD 改 `in_review`；CI 綠燈＋review 通過合併後改 `done`。

## 5. 收尾（永續優化條款）

- 這張卡踩到的坑若屬「規範類」→ 依 docs/09 §4：能自動檢查的加進 lint/script gate；不能的更新 `CLAUDE.md` 或對應 skill。
- 發現 spec 錯誤或不合理 → 不硬做：改 docs/ 提出（獨立 commit），再回頭完成卡。
- Session 結束前確認 BOARD 狀態真實（絕不留「做一半標 done」）。
