# ADR-006: HUB 免密碼登入策略（demo mock OTP → 正式分兩階段）

狀態：✅ demo 部分已採納；正式部分 M7 定案

## 決策
1. **Demo（M1）**：mock OTP —— 輸入 email → 畫面提示固定驗證碼 `123456` → 驗證進入。UI 即最終型（6 格輸入、重發倒數）。
2. **正式第一階段（M7）**：GCP Identity Platform **email link（魔術連結）** —— 零自建後端、防釣魚由 Google 處理；HUB 介面文案調整為「點擊信中連結登入」。
3. **正式第二階段（視 UX 反饋）**：若目標客群（長輩學員、信箱 app 體驗差）反映連結不便，自建 6 碼 OTP：Cloud Run 發信（SendGrid/SES）＋ Identity Platform custom token 換發。

## 理由
- 需求本質是「學生免記密碼」；email link 與 OTP 都滿足，前者交付成本低一個量級。
- 介面先做成 OTP 型（demo 對投資人的體驗敘事較直觀），實作切換只動 auth service，不動頁面 —— 與 ADR-002 的 provider 抽象一致。

## 風險
- Identity Platform email link 在部分郵件 App 內開啟 webview 的 session 銜接問題 —— M7 實測，若不可接受直接跳第二階段。
