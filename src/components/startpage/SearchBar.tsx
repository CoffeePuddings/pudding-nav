"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import type { SearchEngineId } from "@/lib/data/schema";
import { useI18n } from "@/lib/i18n/context";
import { SearchEngineIcon } from "@/components/icons/SearchEngineIcon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ExternalEngineConfig {
  id: Exclude<SearchEngineId, "local">;
  label: string;
  buildUrl: (query: string) => string;
}

const EXTERNAL_ENGINES: ExternalEngineConfig[] = [
  {
    id: "google",
    label: "Google",
    buildUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: "bing",
    label: "Bing",
    buildUrl: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: "duckduckgo",
    label: "DuckDuckGo",
    buildUrl: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
  },
  {
    id: "github",
    label: "GitHub",
    buildUrl: (q) => `https://github.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: "bilibili",
    label: "Bilibili",
    buildUrl: (q) =>
      `https://search.bilibili.com/all?keyword=${encodeURIComponent(q)}`,
  },
];

interface SearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  engine: SearchEngineId;
  onEngineChange: (engine: SearchEngineId) => void;
  openInNewTab: boolean;
  localMatchCount?: number;
  onLocalSubmit?: () => void;
}

/**
 * 顶部聚合搜索框组件：支持切换站内实时筛选或外部搜索引擎（Google/Bing/DuckDuckGo/GitHub/Bilibili）及 `/`、`Esc` 快捷键。
 */
export function SearchBar({
  query,
  onQueryChange,
  engine,
  onEngineChange,
  openInNewTab,
  localMatchCount,
  onLocalSubmit,
}: SearchBarProps) {
  const { t } = useI18n();
  const [engineMenuOpen, setEngineMenuOpen] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const engineOptions = useMemo(
    () => [
      { id: "local" as const, label: t.search.localEngine, buildUrl: null },
      ...EXTERNAL_ENGINES,
    ],
    [t.search.localEngine]
  );

  // 浏览器起始页快捷键：按 "/" 快速聚焦搜索框，按 "Escape" 清空并失焦
  useEffect(() => {
    /**
     * 监听全局按键：非输入态按 `/` 聚焦搜索框，聚焦态按 `Esc` 清空并失焦。
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (event.key === "/" && !isEditing) {
        event.preventDefault();
        inputRef.current?.focus();
      } else if (
        event.key === "Escape" &&
        !engineMenuOpen &&
        document.activeElement === inputRef.current
      ) {
        onQueryChange("");
        inputRef.current?.blur();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onQueryChange, engineMenuOpen]);

  const activeEngine =
    engineOptions.find((item) => item.id === engine) ?? engineOptions[1];
  const isLocalMode = activeEngine.id === "local";

  /**
   * 提交搜索：站内模式触发首项快捷跳转，外部模式拼接查询参数打开对应搜索引擎。
   */
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLocalMode) {
      onLocalSubmit?.();
      return;
    }

    const trimmed = query.trim();
    if (!trimmed || !activeEngine.buildUrl) return;
    const url = activeEngine.buildUrl(trimmed);
    if (openInNewTab) {
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = url;
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[700px] items-center gap-2.5">
      {/* 左侧：无边框纯色搜索引擎下拉选择器 */}
      <DropdownMenu
        modal={false}
        open={engineMenuOpen}
        onOpenChange={setEngineMenuOpen}
      >
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t.search.searchEngine}
            title={t.search.searchEngine}
            className="group inline-flex h-13 shrink-0 cursor-pointer items-center gap-2 rounded-2xl bg-surface px-3.5 text-xs font-medium text-slate-700 shadow-sm shadow-slate-900/[0.05] transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 dark:text-slate-200 dark:shadow-black/30 sm:px-4 sm:text-sm"
          >
            <SearchEngineIcon engine={activeEngine.id} />
            <span>{activeEngine.label}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-65 transition-transform duration-150 group-data-[state=open]:rotate-180" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="start" className="w-44">
          <DropdownMenuRadioGroup
            value={activeEngine.id}
            onValueChange={(nextEngine) =>
              onEngineChange(nextEngine as SearchEngineId)
            }
          >
            {engineOptions.map((item) => (
              <DropdownMenuRadioItem key={item.id} value={item.id}>
                <span className="flex min-w-0 items-center gap-2">
                  <SearchEngineIcon engine={item.id} />
                  <span className="truncate">{item.label}</span>
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 右侧：无边框纯色搜索输入框 */}
      <form
        onSubmit={handleSubmit}
        className="flex h-13 min-w-0 flex-1 items-center rounded-2xl bg-surface px-2.5 shadow-sm shadow-slate-900/[0.05] transition focus-within:shadow-md focus-within:ring-2 focus-within:ring-accent/40 dark:shadow-black/30"
      >
        <div className="flex items-center pl-2 text-slate-400 dark:text-slate-500">
          <Search className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={
            isLocalMode ? t.search.localPlaceholder : t.search.placeholder
          }
          className="min-w-0 flex-1 bg-transparent px-2.5 text-sm text-foreground outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 sm:px-3 sm:text-base"
        />

        {query ? (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            className="mr-1 rounded-lg p-1.5 text-slate-400 transition hover:bg-surface-muted hover:text-slate-700 dark:hover:text-slate-200"
            aria-label={t.search.clear}
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <kbd className="mr-2 hidden rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 sm:inline-block">
            /
          </kbd>
        )}

        {isLocalMode ? (
          query.trim().length > 0 &&
          localMatchCount !== undefined && (
            <span className="mr-1 shrink-0 rounded-xl bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-text">
              {t.search.matchCount.replace("{count}", String(localMatchCount))}
            </span>
          )
        ) : (
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover active:scale-[0.98] sm:px-4.5 sm:text-sm"
          >
            {t.search.submit}
          </button>
        )}
      </form>
    </div>
  );
}
