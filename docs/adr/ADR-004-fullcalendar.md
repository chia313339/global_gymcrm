# ADR-004: 行事曆採 FullCalendar 免費版（不用 premium resource 視圖）

狀態：✅ 已採納（2026-07-14）

## 決策
預約系統使用模板內建的 FullCalendar 6 免費插件（dayGrid / timeGrid / interaction）：月/週/日檢視＋拖拉。**不採用** premium 的 resource-timeline（教練/場地並排欄位視圖）。

## 理由
1. FullCalendar Scheduler（resource 視圖）為商業授權（約 $480/年起）或 GPL —— demo 期不必要的成本與授權風險。
2. 「一目了然誰有課」以免費版達成：教練固定配色＋教練多選篩選＋事件標題含學生名。
3. 模板 `apps/calendar.vue` 已有整合範例，移植成本最低。

## 取捨與後路
- 若客戶強烈需要「教練並排日視圖」，屆時再評估：買 Scheduler 授權，或自建簡化版時間格（rows=教練、columns=30 分鐘槽，HTML grid + drag 事件）—— 已列 backlog（P1），介面掛在 `/booking` 第三個視圖切換，不影響現有架構。
