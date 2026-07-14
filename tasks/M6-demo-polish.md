# M6 Demo 打磨

> 出口條件：[docs/12-demo-script.md](../docs/12-demo-script.md) 15 分鐘腳本全程無中斷；G9 demo-path e2e 綠燈。

### T-6.1｜Seed v2 劇本強化
- **依賴**：M3–M5 完成
- **產出**：seed 升級：3 個月營運數據（趨勢圖好看）、每分店差異化（demo 排行有故事：台中逾期最多）、mia 完整故事線校準（demo 腳本逐步對照）、王小明保留為現場新建（不入 seed）。
- **驗收**：
  - [ ] demo 腳本 16 步所需的每個數字/狀態在 seed 中存在且正確（逐步 checklist）
  - [ ] 不變量測試（G6）綠；seedVersion bump 觸發重灌
- **Review 重點**：數字的商業合理性（月營收/客單價/逾期率像真的健身房）。

### T-6.2｜空/載入/錯誤態補齊
- **依賴**：M5
- **產出**：全站掃描：每列表/詳情三態齊；skeleton 統一；錯誤注入開關下全站走查修漏。
- **驗收**：
  - [ ] 空 seed 模式走全站無「白畫面/undefined」
  - [ ] 錯誤注入下每模組顯示可重試錯誤卡
- **Review 重點**：GEmptyState 文案品質（一句現況+一個行動）。

### T-6.3｜RWD 全站掃描
- **依賴**：M5
- **產出**：375/768/1280 三檔全頁面走查修正；e2e 水平捲動斷言擴大到全路由遍歷 spec。
- **驗收**：
  - [ ] 全路由 e2e 遍歷（登入後 sitemap 迴圈）雙 viewport 無水平捲動、無 console error
  - [ ] 觸控目標抽查 ≥44px（popover/tab/表格操作鈕）
- **Review 重點**：修法用容器 overflow 而非砍功能。

### T-6.4｜8 語系全量翻譯覆核
- **依賴**：M5
- **產出**：i18n-sync 全量跑（17 namespace×8 語系）；術語表覆核抽查；長字串爆版修正（de 型長字問題在 th/vi 也會出現）。
- **驗收**：
  - [ ] i18n:check 綠（無缺 key/空值）
  - [ ] 8 語系各抽 3 頁截圖走查無爆版
  - [ ] 術語表 34 詞在 UI 實際用字一致（抽查腳本）
- **Review 重點**：ja/ko 敬語一致性、vi 全形符號、th 斷詞爆版。

### T-6.5｜Demo 模式輔助
- **依賴**：T-6.1
- **產出**：demo 面板完成版（重置/延遲/錯誤注入/帳號快切浮動鈕）；OTP 提示氣泡；`?demo=reset` 文件化。
- **驗收**：
  - [ ] 重置後 30 秒內回到腳本起始狀態
  - [ ] 快切帳號免走登入頁（DEMO_MODE 限定）
- **Review 重點**：DEMO_MODE=0 時以上全部消失（build flag 驗證）。

### T-6.6｜Firebase Hosting 部署（P1）
- **依賴**：T-6.5
- **產出**：`deploy-dev.yml` 啟用（兩 site：crm/hub）；firebase.json（SPA rewrite）；GCP dev project 手動建立步驟文件（infra/terraform/README 補充）。
- **驗收**：
  - [ ] main 綠燈後自動部署；兩網址可開、mock 全功能可用
  - [ ] deep link 重整不 404（rewrite 正確）
- **Review 重點**：secrets 設定文件化（下一人可重現）。

### T-6.7｜Demo 主線 e2e（G9）
- **依賴**：T-6.5
- **產出**：`e2e/demo-path.spec.ts`：腳本 16 步自動化（CRM 建學生→合約→排課→完課→HUB 簽名→CRM 驗證→收款→後台自訂欄位）跨兩 app context。
- **驗收**：
  - [ ] 全程綠且 <5 分鐘；CI 必跑
  - [ ] 任何人改壞 demo 主線，PR 直接紅（G9 生效證明）
- **Review 重點**：跨 app 的 storage 隔離處理（兩個 baseURL 兩 context）。

### T-6.8｜效能與打包優化（P1）
- **依賴**：T-6.3
- **產出**：route-level code split 檢查、圖表/行事曆按需載入、圖片壓縮；Lighthouse 基準紀錄（首屏/互動）。
- **驗收**：
  - [ ] CRM 首頁與 HUB 首頁 Lighthouse Performance ≥80（本機基準記錄）
  - [ ] 初始 bundle 未包含 FullCalendar/ApexCharts（進對應路由才載）
- **Review 重點**：優化不可破壞 e2e（優化後全綠）。
