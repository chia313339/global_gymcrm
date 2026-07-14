# 任務系統使用說明

## 結構

- **`BOARD.md`** — 唯一狀態看板：所有任務的狀態（todo/in_progress/in_review/done/blocked）只在這裡更新。
- **`M0-bootstrap.md` ~ `M7-backend.md`** — 任務卡定義（不可變的規格；改規格＝先改 docs/ 再改卡）。
- 生命週期與開發流程見 [docs/10-workflow.md](../docs/10-workflow.md)；品質門檻見 [docs/09-quality-ci.md](../docs/09-quality-ci.md)。

## 任務卡格式

```markdown
### T-X.Y｜標題
- **目標**：一句話說明做完後世界的差異
- **依賴**：T-A.B（未 done 不可開工）
- **規格**：docs/ 的對應章節連結
- **產出**：會新增/修改的主要檔案範圍
- **驗收**：
  - [ ] 可驗證的條件（[E2E] 標記 = 必須落成 Playwright spec）
- **驗證**：本地驗證的指令與瀏覽器步驟
- **Review 重點**：人工/AI review 特別要看的地方
```

## 規則

1. 一次一卡、先改 BOARD 再動工；驗收條件全過才算 done。
2. 每張卡完成的定義（DoD）除卡上驗收外，一律包含：`pnpm verify` 綠、8 語系 key 齊（動到 UI 文案時）、375px+1280px 瀏覽器實測（動到頁面時）、seed 更新（動到 schema 時）。
3. 卡太大（預估 diff >800 行）→ 拆卡：新增 T-X.Ya/T-X.Yb 並在 BOARD 註記。
4. P 欄：**P0**＝投資人 demo 必要；**P1**＝加分項，時間不夠先跳過（在 BOARD 的 backlog 區塊追蹤）。
