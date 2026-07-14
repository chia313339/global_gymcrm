// 由 tooling/scripts/gen-i18n.mjs 產生的 locale JSON 匯入（單一真相）
import en from '../locales/en.json';
import id from '../locales/id.json';
import ja from '../locales/ja.json';
import ko from '../locales/ko.json';
import th from '../locales/th.json';
import vi from '../locales/vi.json';
import zhCN from '../locales/zh-CN.json';
import zhTW from '../locales/zh-TW.json';

export const messages = {
    'zh-TW': zhTW,
    'zh-CN': zhCN,
    en,
    vi,
    th,
    id,
    ja,
    ko,
} as const;
