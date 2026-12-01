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

/**
 * 读取浏览器首选语言并映射到受支持的语种（默认回退为 `zh-CN`）。
 */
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

/**
 * 客户端读取当前语言快照：优先取 `localStorage` 中用户保存的偏好，否则自动探测浏览器语言。
 */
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

/**
 * 服务端预渲染（SSR）期间的默认语言快照，确保与首屏 `<html lang="zh-CN">` 一致。
 */
function getServerLocaleSnapshot(): Locale {
  return "zh-CN";
}

/**
 * 订阅跨标签页 `storage` 事件与站内自定义语言切换事件，驱动 `useSyncExternalStore` 刷新。
 */
function subscribeLocale(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  // 统一包装事件回调，避免向 window 监听器直接透传额外参数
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

  /**
   * 切换界面语言并持久化到 `localStorage`，同时派发全局自定义事件同步所有消费者。
   */
  const setLocale = useCallback((next: Locale) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // 忽略受限环境下的 localStorage 写入异常
    }
    window.dispatchEvent(new Event(LOCALE_EVENT));
  }, []);

  /**
   * 按 `SUPPORTED_LOCALES` 顺序循环切换到下一个受支持的语言。
   */
  const toggleLocale = useCallback(() => {
    const currentIndex = SUPPORTED_LOCALES.indexOf(locale);
    const nextLocale =
      SUPPORTED_LOCALES[(currentIndex + 1) % SUPPORTED_LOCALES.length];
    setLocale(nextLocale);
  }, [locale, setLocale]);

  /**
   * 将多语言文本对象解析为当前激活语言的展示字符串。
   */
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

/**
 * 获取当前多语言上下文（语言代码、切换方法、界面词典 `t` 与文本解析函数 `localize`）。
 */
export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return ctx;
}
