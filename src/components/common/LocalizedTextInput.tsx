"use client";

import { useState, type KeyboardEvent } from "react";
import { Languages } from "lucide-react";
import type { LocalizedText } from "@/lib/data/schema";
import { useI18n } from "@/lib/i18n/context";
import { LOCALE_OPTIONS, type Locale } from "@/lib/i18n/dictionaries";

export type LocalizedDraft = Record<Locale, string>;

/**
 * 生成包含 `zh-CN`、`en`、`ja` 三个空字符串键的多语言编辑草稿对象。
 */
export function createEmptyLocalizedDraft(): LocalizedDraft {
  return {
    "zh-CN": "",
    en: "",
    ja: "",
  };
}

/**
 * 将现有 `LocalizedText` 转换为受控三语表单草稿；若原值为纯字符串，则归入当前网页语言。
 */
export function toLocalizedDraft(
  value: LocalizedText | undefined,
  activeLocale: Locale
): LocalizedDraft {
  if (!value) {
    return createEmptyLocalizedDraft();
  }
  if (typeof value === "string") {
    return {
      ...createEmptyLocalizedDraft(),
      [activeLocale]: value,
    };
  }
  return {
    "zh-CN": value["zh-CN"] ?? "",
    en: value.en ?? "",
    ja: value.ja ?? "",
  };
}

/**
 * 检查三语草稿中是否至少填写了一种非空语言文本。
 */
export function hasLocalizedDraftValue(draft: LocalizedDraft): boolean {
  return Boolean(
    draft["zh-CN"].trim() || draft.en.trim() || draft.ja.trim()
  );
}

/**
 * 将多语言草稿序列化为 LocalizedText：
 * 仅保留非空语言键；默认单输入框编辑的是当前网页语言，因此保存语言与网页语言保持一致。
 */
export function buildLocalizedTextFromDraft(
  draft: LocalizedDraft
): LocalizedText | undefined {
  const zh = draft["zh-CN"].trim();
  const en = draft.en.trim();
  const ja = draft.ja.trim();

  if (!zh && !en && !ja) {
    return undefined;
  }

  const result: { "zh-CN"?: string; en?: string; ja?: string } = {};
  if (zh) result["zh-CN"] = zh;
  if (en) result.en = en;
  if (ja) result.ja = ja;
  return result;
}

interface LocalizedTextInputProps {
  label?: string;
  value: LocalizedDraft;
  onChange: (next: LocalizedDraft) => void;
  placeholder?: string;
  autoFocus?: boolean;
  compact?: boolean;
  onEnterPress?: () => void;
}

const SINGLE_INPUT_CLASS =
  "w-full rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-accent/35 dark:placeholder:text-slate-500";

const COMPACT_SINGLE_INPUT_CLASS =
  "w-full rounded-xl bg-surface px-3 py-2 text-xs text-foreground outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-accent/35 dark:placeholder:text-slate-500";

const MULTI_ROW_INPUT_CLASS =
  "w-full rounded-lg bg-surface px-2.5 py-1.5 text-xs text-foreground outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-accent/35 dark:placeholder:text-slate-500";

/**
 * 可折叠的多语言文本输入组件：默认以单输入框编辑当前网页语言，点击「多语言」可展开填写三语文案。
 */
export function LocalizedTextInput({
  label,
  value,
  onChange,
  placeholder,
  autoFocus = false,
  compact = false,
  onEnterPress,
}: LocalizedTextInputProps) {
  const { locale, t } = useI18n();

  const otherFallback =
    LOCALE_OPTIONS.map((opt) =>
      opt.code !== locale ? value[opt.code].trim() : ""
    ).find(Boolean) ?? "";

  // 若当前网页语言为空但其他语言已有文案，自动展开便于查看与补充翻译
  const [expanded, setExpanded] = useState(
    () => !value[locale].trim() && Boolean(otherFallback)
  );

  const filledCount = LOCALE_OPTIONS.filter(
    (opt) => value[opt.code].trim().length > 0
  ).length;

  /**
   * 更新指定语言键的输入文本并回传最新草稿对象。
   */
  const handleLocaleChange = (targetLocale: Locale, nextVal: string) => {
    onChange({
      ...value,
      [targetLocale]: nextVal,
    });
  };

  /**
   * 当外层传入 `onEnterPress` 回调时，捕获回车键提交（如弹窗内快速创建分类）。
   */
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (onEnterPress && event.key === "Enter") {
      event.preventDefault();
      onEnterPress();
    }
  };

  const toggleButton = (
    <button
      type="button"
      onClick={() => setExpanded((prev) => !prev)}
      aria-expanded={expanded}
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium transition ${
        expanded || filledCount > 1
          ? "bg-accent-soft text-accent-text"
          : "text-slate-500 hover:bg-surface-muted hover:text-foreground dark:text-slate-400"
      }`}
    >
      <Languages className="h-3 w-3 shrink-0" />
      <span>{t.actions.multilingual}</span>
      {filledCount > 1 && (
        <span className="rounded bg-accent/15 px-1 text-[10px] leading-tight font-semibold">
          {filledCount}
        </span>
      )}
    </button>
  );

  return (
    <div>
      {label ? (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {label}
          </label>
          {toggleButton}
        </div>
      ) : (
        <div className="mb-1 flex justify-end">{toggleButton}</div>
      )}

      {!expanded ? (
        <input
          type="text"
          value={value[locale]}
          onChange={(e) => handleLocaleChange(locale, e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={otherFallback || placeholder}
          autoFocus={autoFocus}
          className={compact ? COMPACT_SINGLE_INPUT_CLASS : SINGLE_INPUT_CLASS}
        />
      ) : (
        <div
          className={`space-y-2 rounded-xl p-2.5 animate-ui-fade-in ${
            compact ? "bg-surface/70" : "bg-surface-muted/75"
          }`}
        >
          {LOCALE_OPTIONS.map((opt) => {
            const isCurrent = opt.code === locale;
            return (
              <div key={opt.code} className="flex items-center gap-2">
                <span
                  className={`flex w-16 shrink-0 items-center gap-1 text-[11px] font-medium ${
                    isCurrent
                      ? "text-accent-text"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                </span>
                <input
                  type="text"
                  value={value[opt.code]}
                  onChange={(e) => handleLocaleChange(opt.code, e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={isCurrent ? placeholder : opt.label}
                  autoFocus={autoFocus && isCurrent}
                  className={MULTI_ROW_INPUT_CLASS}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
