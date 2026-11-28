"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  dictionaries,
  resolveLocalizedText,
  SUPPORTED_LOCALES,
  type Dictionary,
  type Locale,
} from "./dictionaries";
import type { LocalizedText } from "@/lib/data/schema";

const LOCALE_STORAGE_KEY = "puddingnav:locale";
const LOCALE_EVENT = "puddingnav:locale-change";

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: Dictionary;
  localize: (text: LocalizedText | undefined) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function detectBrowserLocale(): Locale {
  if (typeof window === "undefined") return "zh-CN";
  const rawLang = (
    window.navigator.language ||
    window.navigator.languages?.[0] ||
    ""
  ).toLowerCase();

  if (rawLang.startsWith("zh")) return "zh-CN";
  if (rawLang.startsWith("ja")) return "ja";
  if (rawLang.startsWith("en")) return "en";
  return "zh-CN";
}

function getClientLocaleSnapshot(): Locale {
  if (typeof window === "undefined") return "zh-CN";
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved && SUPPORTED_LOCALES.includes(saved as Locale)) {
      return saved as Locale;
    }
  } catch {
    // 忽略受限环境下的 localStorage 访问异常
  }
  return detectBrowserLocale();
}

function getServerLocaleSnapshot(): Locale {
  return "zh-CN";
}

function subscribeLocale(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(LOCALE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(LOCALE_EVENT, handler);
  };
}

/**
 * 轻量多语言 Context Provider（类似 Vue 的 vue-i18n）。
 * 使用 React 官方的 useSyncExternalStore 同步 localStorage 与多标签页语言状态，
 * 既避免 hydration mismatch，又 100% 兼容 `output: 'export'` 纯静态导出。
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getClientLocaleSnapshot,
    getServerLocaleSnapshot
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // 忽略受限环境下的 localStorage 写入异常
    }
    window.dispatchEvent(new Event(LOCALE_EVENT));
  }, []);

  const toggleLocale = useCallback(() => {
    const currentIndex = SUPPORTED_LOCALES.indexOf(locale);
    const nextLocale =
      SUPPORTED_LOCALES[(currentIndex + 1) % SUPPORTED_LOCALES.length];
    setLocale(nextLocale);
  }, [locale, setLocale]);

  const localize = useCallback(
    (text: LocalizedText | undefined) => resolveLocalizedText(text, locale),
    [locale]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: dictionaries[locale],
      localize,
    }),
    [locale, setLocale, toggleLocale, localize]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return ctx;
}
