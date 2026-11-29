import { en } from "./locales/en";
import { ja } from "./locales/ja";
import { zhCN } from "./locales/zh-CN";
import type { Dictionary, Locale } from "./types";

export {
  LOCALE_META,
  LOCALE_OPTIONS,
  resolveLocalizedText,
  SUPPORTED_LOCALES,
  type Dictionary,
  type Locale,
  type LocaleOption,
} from "./types";

export const dictionaries: Record<Locale, Dictionary> = {
  "zh-CN": zhCN,
  en,
  ja,
};
