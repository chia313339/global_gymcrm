# ADR-003: 正式後端資料庫採 Cloud SQL（PostgreSQL）

狀態：🕒 已決策、M7 生效（demo 期不落地）

## 決策
多租戶單庫（row-level `org_id` 隔離）PostgreSQL on Cloud SQL；ORM 採 Drizzle（TS 原生、可與 zod schema 對齊）。

## 理由
1. 本系統核心是**關聯與聚合**：合約↔分期↔流水帳↔預約↔簽名的一致性（transaction）、績效/財務報表的 group by —— 關聯式資料庫的主場；Firestore 做聚合報表要自建物化視圖，成本更高。
2. 會計語意（沖銷不刪、原子收款）需要 transaction 保證。
3. 團隊單語言（TS）棧：Drizzle schema 可由 `@gymcrm/schemas` 的 zod schema 衍生，維持單一真相來源。

## 取捨
- Cloud SQL 有固定成本（dev 可用最小機型或 Cloud SQL 免費層替代品：dev 期先跑 docker postgres）。
- 若未來某些高頻低結構資料（如裝置事件）需要，可另掛 Firestore，不影響本決策。
