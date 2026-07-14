# 10. 開發工作流程（任務 → 開發 → Review → 合併）

> 適用：人類開發者與 Claude Code session。每個任務走完同一條生命線，品質由 CI 把關（[09-quality-ci.md](09-quality-ci.md)），流程只負責順序與交接。

## 1. 任務生命週期

```
📋 tasks/BOARD.md（唯一狀態看板）
todo → in_progress → in_review → done
                └─ blocked（記原因＋依賴任務 ID）
```

規則：
1. **一次只做一張卡**。開工前把 BOARD 狀態改 `in_progress`（附日期）。
2. 依賴未完成的卡不可開工（卡上 `依賴:` 欄位）。
3. 卡的內容（範圍/驗收條件）開工後不可偷改；發現 spec 問題 → 先改 docs/ 提 PR 討論，再回來做卡。

## 2. 單一任務標準流程（dev-task skill 的骨架）

```
① 讀卡與規格      tasks/M*.md 的任務卡 + 卡上引用的 docs/ 章節
② 開分支          feat/T-2.3-students-list（命名：type/任務ID-slug）
③ 實作            遵守 CLAUDE.md 硬規則（api-client、i18n、@gymcrm/ui、權限）
④ 補齊配套        單元/契約測試、[E2E] 條目的 spec、8 語系 key（i18n-sync）、
                  seed 更新（schema 有動時）
⑤ 本地驗證        pnpm verify；瀏覽器實測 375px+1280px（verify-app skill），
                  截圖存 PR 用
⑥ 自我 review     對卡上每條驗收條件逐條打勾，貼進 PR；跑 /code-review
⑦ 發 PR           模板填齊（任務 ID、截圖、checklist）→ CI 跑
⑧ Review          見 §3 → 修到綠 → merge（squash，訊息含任務 ID）
⑨ 收尾            BOARD 改 done；學到的坑 → 寫入 CLAUDE.md 或變成 lint rule
                  （見 09 §4 自我強化條款）
```

## 3. Review 機制（雙層）

| 層 | 執行者 | 檢查什麼 |
|---|---|---|
| 自動 | CI（G1–G9） | 可機器判定的一切 —— 不通過不進人工 review |
| 人工/AI | Chris 或 Claude `/code-review` | ①驗收條件真的達成（對照卡逐條）②spec 一致性（口徑、錯誤碼、i18n 用語查術語表）③UX 走查（截圖/實測）④架構邊界（有沒有偷穿 api-client、邏輯寫進頁面） |

Review 產出三選一：**approve** / **request changes**（列點、引用檔案行號）/ **spec issue**（規格本身要改 → 開 docs PR）。

## 4. 分支與提交約定

- `main` 受保護；一卡一分支一 PR，squash merge。
- Commit/PR 標題：`feat(students): T-2.3 學生列表與篩選`（type: feat/fix/docs/chore/test/refactor）。
- PR 大小警戒：>800 行 diff 應回頭檢討卡是否該拆（拆卡 → 更新 tasks/）。

## 5. 每個里程碑收尾（Milestone Review）

1. 跑 `pnpm verify:full` 全綠。
2. 對照 `tasks/M*.md` 頂部「里程碑出口條件」逐條驗證，記錄在 BOARD。
3. 用 demo 視角走一次新功能（老闆帳號＋手機視角各一遍）。
4. 回顧：哪些規範該升級成 CI gate？哪些 spec 與實作出現落差？→ 更新 docs/、CLAUDE.md、skills。

## 6. Claude Code session 啟動约定

新 session 開場建議指令：
- 「執行下一個任務」→ dev-task skill 讀 BOARD 找第一張無阻塞 todo 卡。
- 「執行 T-2.3」→ 指定卡。
- 「里程碑 M2 收尾」→ 走 §5。

Session 結束前必做：BOARD 狀態真實反映進度；未完成的卡記 blocked 原因，不留「半做完但看板說 done」的狀態。
