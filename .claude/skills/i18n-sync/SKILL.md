---
name: i18n-sync
description: 將 GymCRM 的 zh-TW 文案同步翻譯到其他 7 個語系（zh-CN/en/vi/th/id/ja/ko），使用健身房術語表確保用詞一致。新增或修改任何 UI 文案後、以及 i18n:check 紅燈時觸發。
---

# 8 語系同步翻譯

## 前置

1. 讀 `docs/05-i18n.md` §4 術語表 —— 表中詞彙的譯法**強制使用**，不得自由發揮（例：教練 ja=トレーナー 不是 コーチ；學生 vi=Học viên 不是 Sinh viên）。
2. 找出差異：跑 `pnpm i18n:check`，或 diff `packages/i18n/locales/zh-TW/` 與其他語系的 key。

## 翻譯規則

- 基準：zh-TW 是唯一手寫來源；其餘 7 語系由此翻譯。
- 佔位符 `{name}`、`{count}` 原樣保留（位置可依語法移動）。
- 語氣：CRM（2B）簡潔專業；`hub.json`（2C）親切口語 —— 兩個 namespace 語氣不同，ja/ko 的敬語等級：CRM 用です/ます體、합니다體；HUB 可較輕鬆但仍禮貌。
- 長度敏感：按鈕/Tab 文案譯文盡量 ≤ 原文 1.5 倍（th/vi 容易過長，優先選短詞）。
- 單位詞：「N 堂」→ en `N sessions`（複數 pipe）、ja `N回`、ko `N회`、th `N เซสชัน`、vi `N buổi`、id `N sesi`、zh-CN `N 课时`。
- 日期語序、標點（全形/半形）依語系慣例；勿在譯文硬編日期格式（格式化交給 util）。
- 不確定的健身術語：先查該語系主流健身 App 用語習慣再譯，並**把新詞補進 docs/05 §4 術語表**（8 語系一次補齊）。

## 執行

1. 對每個缺 key 的語系檔補譯（保持 JSON key 順序與 zh-TW 一致，方便 diff）。
2. 跑 `pnpm i18n:check` 至綠燈（key 齊、佔位符一致、無空值、無 CJK 殘留於非 CJK 語系）。
3. 抽查：在瀏覽器切 vi/th/ja 看剛改的頁面有無爆版（長字換行）。

## 禁止

- 機械直譯 UI 慣用語（「儲存」th 用 บันทึก 不是 เก็บ；「登出」ja 用 ログアウト）。
- 為過 check 塞 placeholder 文字或複製 zh-TW 原文充數 —— check 會抓 CJK 殘留，且 demo 會露餡。
