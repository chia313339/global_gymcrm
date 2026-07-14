---
name: new-crm-module
description: 為 GymCRM 的 CRM app 建立一個標準模組頁面組（列表＋詳情＋表單＋service＋mock＋i18n＋測試）。做任何「新增 XX 管理頁面」類任務時觸發，確保所有模組長得一致。
---

# 建立標準 CRM 模組

依 `docs/07-crm/00-overview.md` 的共用頁面模式，一個模組的完整交付物如下（缺一即不完整）：

## 交付物 Checklist

```
apps/crm/pages/{module}/index.vue        列表頁（GPageHeader＋篩選列＋GDataTable 三態）
apps/crm/pages/{module}/[id].vue         詳情頁（摘要卡＋GTabs）
apps/crm/components/{module}/FormDrawer.vue   新增/編輯 Drawer（一律 GFormBuilder）
packages/api-client/src/services/{module}.ts  service（介面已定義於 docs/03 §1）
packages/api-client/src/mock/{module}.ts      MockProvider 實作（業務規則在這裡）
packages/api-client/tests/contract/{module}.spec.ts  契約測試
packages/mock-data/src/{module}.ts       seed 工廠＋劇本資料
packages/i18n/locales/zh-TW/{module}.json     文案（其他 7 語系跑 i18n-sync）
apps/crm/…sidebar 導覽項（i18n key＋permission）
e2e/specs/T-X.Y-{module}.spec.ts         卡上 [E2E] 條目
```

## 步驟

1. **先讀規格**：`docs/07-crm/{對應模組}.md`＋`docs/02-data-model.md` 對應實體 —— 欄位、狀態機、權限、驗收條件都在裡面，不要自己發明。
2. **由內而外**：schemas（如需新欄位）→ mock-data seed → mock service（含 scope 過濾與錯誤碼）→ 契約測試綠 → 再寫頁面。頁面是最後一步，因為它只是消費 service。
3. **列表頁**規範：篩選條件進 URL query；三態齊；<768px 處理（橫捲凍結首欄或卡片切換）。
4. **表單**規範：一律 GFormBuilder 吃「固定欄位＋CustomFieldDef」；錯誤顯示走 ApiError.details 欄位級映射。
5. **權限**：頁面 meta.permission、按鈕 GCan、mock 內二次檢查 —— 三層都要。
6. 完成後回到 dev-task skill 的驗證步驟。

## 常見錯誤（前人踩過的坑，違者 review 必退）

- 把扣堂/狀態機等業務邏輯寫在頁面或 store —— 一律在 mock provider（未來平移後端）。
- 忘記 seed：頁面空空的 demo 不了；每個新實體 seed 至少 15 筆有故事的資料。
- DataTable 用原生而非 GDataTable、表單手刻而非 GFormBuilder —— 全站一致性破壞。
