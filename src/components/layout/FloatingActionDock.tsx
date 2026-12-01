"use client";

import { useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import {
  ArrowUp,
  Check,
  DatabaseBackup,
  FolderPlus,
  LayoutGrid,
  LayoutList,
  Monitor,
  Moon,
  Plus,
  Settings,
  Sun,
} from "lucide-react";
import {
  ACCENT_THEMES,
  type AccentTheme,
  type ViewMode,
} from "@/lib/data/schema";
import { GITHUB_REPO_URL } from "@/lib/config";
import { useI18n } from "@/lib/i18n/context";
import { SearchEngineIcon } from "@/components/icons/SearchEngineIcon";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { LanguageMenu } from "./LanguageMenu";

interface FloatingActionDockProps {
  accentTheme: AccentTheme;
  onAccentChange: (accent: AccentTheme) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onOpenAddModal: () => void;
  onOpenManageCategories: () => void;
  onOpenMigrationModal: () => void;
}

/**
 * 空订阅函数，供 `useSyncExternalStore` 检测客户端是否已完成挂载。
 */
const emptySubscribe = () => () => {};

/**
 * 订阅浏览器窗口滚动事件，用于驱动“回到顶部”悬浮按钮显隐。
 */
function subscribeScrollTop(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

/**
 * 客户端读取当前垂直滚动偏移是否超过阈值（240px）。
 */
function getScrollTopSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.scrollY > 240;
}

/**
 * 服务端渲染阶段默认隐藏“回到顶部”按钮，避免首屏 hydration 不一致。
 */
function getServerScrollTopSnapshot(): boolean {
  return false;
}

const ACCENT_SWATCH_CLASSES: Record<AccentTheme, string> = {
  red: "bg-red-500",
  orange: "bg-orange-500",
  amber: "bg-amber-500",
  yellow: "bg-yellow-500",
  lime: "bg-lime-500",
  green: "bg-green-500",
  emerald: "bg-emerald-500",
  teal: "bg-teal-500",
  cyan: "bg-cyan-500",
  sky: "bg-sky-500",
  blue: "bg-blue-500",
  indigo: "bg-indigo-500",
  violet: "bg-violet-500",
  purple: "bg-purple-500",
  fuchsia: "bg-fuchsia-500",
  pink: "bg-pink-500",
  rose: "bg-rose-500",
  zinc: "bg-zinc-700 dark:bg-zinc-500",
};

const DOCK_BUTTON_CLASS =
  "flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-surface text-slate-700 shadow-md shadow-slate-900/8 transition-all duration-[260ms] ease-[var(--ease-spring-bouncy)] hover:-translate-y-0.5 hover:scale-105 hover:bg-surface-muted active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 dark:text-slate-200 dark:shadow-black/40";

/**
 * 右下角 Go Nav 风格精简悬浮操作栏：
 * - 自上而下：回到顶部、GitHub 仓库、设置主圆钮（Radix Popover）
 * - 使用 Radix Tooltip 替换原生 title 气泡，设置面板含 6×3 圆角方形主题调色板
 */
export function FloatingActionDock({
  accentTheme,
  onAccentChange,
  viewMode,
  onViewModeChange,
  onOpenAddModal,
  onOpenManageCategories,
  onOpenMigrationModal,
}: FloatingActionDockProps) {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const showBackToTop = useSyncExternalStore(
    subscribeScrollTop,
    getScrollTopSnapshot,
    getServerScrollTopSnapshot
  );

  const activeTheme = mounted ? theme : undefined;

  const themeOptions = [
    { id: "light", label: t.actions.themeLight, Icon: Sun },
    { id: "dark", label: t.actions.themeDark, Icon: Moon },
    { id: "system", label: t.actions.themeSystem, Icon: Monitor },
  ] as const;

  const viewModeOptions = [
    { id: "card", label: t.actions.viewCard, Icon: LayoutList },
    { id: "icon", label: t.actions.viewIcon, Icon: LayoutGrid },
  ] as const;

  return (
    <div className="fixed right-4 bottom-5 z-30 flex flex-col items-center gap-2.5 sm:right-6 sm:bottom-6">
      {/* 1. 回到顶部 */}
      <Tooltip open={showBackToTop ? undefined : false}>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label={t.actions.backToTop}
            aria-hidden={!showBackToTop}
            tabIndex={showBackToTop ? 0 : -1}
            className={`${DOCK_BUTTON_CLASS} ${
              showBackToTop
                ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
                : "pointer-events-none translate-y-2 scale-75 opacity-0"
            }`}
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="left">{t.actions.backToTop}</TooltipContent>
      </Tooltip>

      {/* 2. GitHub 仓库 */}
      <Tooltip>
        <TooltipTrigger asChild>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.actions.githubRepo}
            className={DOCK_BUTTON_CLASS}
          >
            <SearchEngineIcon engine="github" className="h-5 w-5" />
          </a>
        </TooltipTrigger>
        <TooltipContent side="left">{t.actions.githubRepo}</TooltipContent>
      </Tooltip>

      {/* 3. 设置主按钮（Radix Popover + Tooltip） */}
      <Popover open={settingsOpen} onOpenChange={setSettingsOpen}>
        <Tooltip open={settingsOpen ? false : undefined}>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={t.actions.settings}
                className="group flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-accent/30 transition-all duration-[260ms] ease-[var(--ease-spring-bouncy)] hover:-translate-y-0.5 hover:scale-105 hover:bg-accent-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              >
                <Settings className="h-5 w-5 transition-transform duration-300 group-data-[state=open]:rotate-45" />
              </button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="left">{t.actions.settings}</TooltipContent>
        </Tooltip>

        <PopoverContent side="left" align="end" className="w-72 space-y-3.5">
          <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
            {t.actions.settings}
          </p>

          {/* 快捷操作区 */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                onOpenAddModal();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-[13px] font-semibold text-white transition hover:bg-accent-hover active:scale-[0.99]"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.actions.addBookmark}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                onOpenManageCategories();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-surface-muted px-3 py-2 text-[13px] font-medium text-slate-700 transition hover:bg-surface-hover dark:text-slate-200"
            >
              <FolderPlus className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.actions.manageCategories}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                onOpenMigrationModal();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-surface-muted px-3 py-2 text-[13px] font-medium text-slate-700 transition hover:bg-surface-hover dark:text-slate-200"
            >
              <DatabaseBackup className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.actions.dataMigration}</span>
            </button>
          </div>

          {/* 视图模式（2 段式切换条） */}
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.actions.viewMode}
            </p>
            <div
              role="group"
              aria-label={t.actions.viewMode}
              className="grid grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1"
            >
              {viewModeOptions.map(({ id, label, Icon }) => {
                const isActive = viewMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onViewModeChange(id)}
                    aria-pressed={isActive}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? "bg-surface text-accent-text shadow-xs"
                        : "text-slate-600 hover:text-foreground dark:text-slate-400"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 外观显示（3 段式切换条） */}
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.actions.appearance}
            </p>
            <div
              role="group"
              aria-label={t.actions.appearance}
              className="grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1"
            >
              {themeOptions.map(({ id, label, Icon }) => {
                const isActive = activeTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTheme(id)}
                    aria-pressed={isActive}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? "bg-surface text-accent-text shadow-xs"
                        : "text-slate-600 hover:text-foreground dark:text-slate-400"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 语言切换行 */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.actions.language}
            </span>
            <LanguageMenu placement="up" />
          </div>

          {/* 18 色 Tailwind CSS 调色板（6 × 3 圆角方形色块） */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.actions.accentTheme}
              </span>
              <span className="text-xs font-medium text-accent-text">
                {t.accents[accentTheme]}
              </span>
            </div>

            <div
              role="group"
              aria-label={t.actions.accentTheme}
              className="grid grid-cols-6 justify-items-center gap-1.5 rounded-xl bg-surface-muted p-2"
            >
              {ACCENT_THEMES.map((colorId) => {
                const isSelected = accentTheme === colorId;
                const label = t.accents[colorId];
                return (
                  <Tooltip key={colorId}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => onAccentChange(colorId)}
                        aria-label={label}
                        aria-pressed={isSelected}
                        className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 ${
                          ACCENT_SWATCH_CLASSES[colorId]
                        } ${
                          isSelected
                            ? "ring-2 ring-foreground/45 ring-offset-2 ring-offset-surface-muted"
                            : ""
                        }`}
                      >
                        {isSelected && (
                          <Check
                            className="h-3 w-3 animate-ui-check-pop text-white"
                            strokeWidth={3}
                          />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top">{label}</TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
