"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  EyeOff,
  GripVertical,
  Lock,
  MoreHorizontal,
  Pencil,
  Pin,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { NavItem, ViewMode } from "@/lib/data/schema";
import { useI18n } from "@/lib/i18n/context";
import { SiteFavicon } from "@/components/common/SiteFavicon";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface BookmarkCardProps {
  item: NavItem;
  openInNewTab: boolean;
  viewMode?: ViewMode;
  mode?: "normal" | "hidden";
  sortMode?: boolean;
  isDragging?: boolean;
  isDragOver?: boolean;
  dragRef?: (node: HTMLElement | null) => void;
  onDragStart?: (event: DragEvent<HTMLDivElement>) => void;
  onDragOver?: (event: DragEvent<HTMLDivElement>) => void;
  onDragLeave?: () => void;
  onDrop?: (event: DragEvent<HTMLDivElement>) => void;
  onDragEnd?: () => void;
  onTogglePin?: (id: string) => void;
  onEdit?: (item: NavItem) => void;
  onHide?: (id: string) => void;
  onRestore?: (id: string) => void;
  onPermanentDelete?: (id: string) => void;
}

/**
 * 从完整 URL 中提取不含 `www.` 的主机名，当站点无描述时作为副标题展示。
 */
function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const ACTION_ENTER_CLASS =
  "transition-all duration-[280ms] ease-[var(--ease-spring-bouncy)] sm:-translate-y-2 sm:scale-75 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:scale-100 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:scale-100 sm:group-focus-within:opacity-100";

const ACTION_DELAY_STEP_1 =
  "sm:group-hover:delay-[50ms] sm:group-focus-within:delay-[50ms]";

const ACTION_DELAY_STEP_2 =
  "sm:group-hover:delay-[100ms] sm:group-focus-within:delay-[100ms]";

const ACTION_BUTTON_BASE_CLASS =
  "group/btn inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-xs font-medium active:scale-95 sm:h-8 sm:w-auto sm:border sm:border-slate-200/90 sm:bg-surface sm:px-2 sm:shadow-md sm:shadow-slate-900/10 dark:sm:border-white/12 dark:sm:shadow-black/45";

const ACTION_ICON_CLASS = "h-3.5 w-3.5 shrink-0";

const ICON_MENU_ICON_CLASS = "h-3 w-3 shrink-0";

const ICON_MENU_ITEM_BASE_CLASS =
  "group/btn inline-flex h-6 cursor-pointer items-center justify-center rounded-full border border-slate-200/90 bg-surface px-1.5 text-[11px] font-medium shadow-md shadow-slate-900/10 transition-all duration-[280ms] ease-[var(--ease-spring-bouncy)] active:scale-95 sm:h-7 sm:px-2 dark:border-white/12 dark:shadow-black/45";

/**
 * 悬浮操作按钮的可展开文字标签（桌面端悬停平滑展开宽度，移动端图标模式下常显）。
 */
function ActionButtonLabel({
  label,
  alwaysShowOnMobile = false,
}: {
  label: string;
  alwaysShowOnMobile?: boolean;
}) {
  if (alwaysShowOnMobile) {
    return (
      <span className="ml-1 whitespace-nowrap sm:ml-0 sm:grid sm:grid-cols-[0fr] sm:opacity-0 sm:transition-[grid-template-columns,opacity,margin] sm:duration-[220ms] sm:ease-[var(--ease-out-expo)] sm:group-hover/btn:ml-1 sm:group-hover/btn:grid-cols-[1fr] sm:group-hover/btn:opacity-100 sm:group-focus-visible/btn:ml-1 sm:group-focus-visible/btn:grid-cols-[1fr] sm:group-focus-visible/btn:opacity-100">
        <span className="overflow-hidden whitespace-nowrap">{label}</span>
      </span>
    );
  }

  return (
    <span className="hidden sm:grid sm:grid-cols-[0fr] sm:opacity-0 sm:transition-[grid-template-columns,opacity,margin] sm:duration-[220ms] sm:ease-[var(--ease-out-expo)] sm:group-hover/btn:ml-1.5 sm:group-hover/btn:grid-cols-[1fr] sm:group-hover/btn:opacity-100 sm:group-focus-visible/btn:ml-1.5 sm:group-focus-visible/btn:grid-cols-[1fr] sm:group-focus-visible/btn:opacity-100">
      <span className="overflow-hidden whitespace-nowrap">{label}</span>
    </span>
  );
}

/**
 * 书签展示组件：同时支持「卡片」与「图标」两种视图模式，以及普通态、隐藏态与拖拽排序态交互。
 */
export function BookmarkCard({
  item,
  openInNewTab,
  viewMode = "card",
  mode = "normal",
  sortMode = false,
  isDragging = false,
  isDragOver = false,
  dragRef,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
  onTogglePin,
  onEdit,
  onHide,
  onRestore,
  onPermanentDelete,
}: BookmarkCardProps) {
  const { t, localize } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const iconTileRef = useRef<HTMLDivElement>(null);
  const title = localize(item.title);
  const description = localize(item.description);
  const subtitle = description || getHostname(item.url);
  const tags = item.tags.map((tag) => tag.trim()).filter(Boolean);
  const isPrivate = item.visibility === "private";

  const pinLabel = item.pinned ? t.actions.unpin : t.actions.pin;
  const hasTooltip = Boolean(description) || tags.length > 0;

  useEffect(() => {
    if (!menuOpen) return;

    /**
     * 点击卡片外部区域时自动收起图标模式下的更多操作菜单。
     */
    const handlePointerDown = (event: PointerEvent) => {
      if (
        iconTileRef.current &&
        !iconTileRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    /**
     * 按下 Esc 键时关闭当前展开的操作菜单。
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const tooltipContent = hasTooltip ? (
    <TooltipContent
      side="bottom"
      sideOffset={viewMode === "icon" ? 4 : 10}
      className="pointer-events-none hidden max-w-[300px] whitespace-normal break-words rounded-xl px-2.5 py-2 text-xs leading-relaxed font-normal shadow-lg sm:block"
    >
      {description && <p>{description}</p>}
      {tags.length > 0 && (
        <div
          className={
            description
              ? "mt-1.5 flex flex-wrap items-center gap-1"
              : "flex flex-wrap items-center gap-1"
          }
        >
          {tags.map((tag, index) => (
            <span
              key={`${tag}-${index}`}
              className="inline-flex items-center rounded-md bg-white/15 px-1.5 py-0.5 text-[11px] leading-none font-medium text-background/90 dark:bg-black/10"
            >
              <span aria-hidden="true" className="mr-0.5 opacity-60">
                #
              </span>
              {tag}
            </span>
          ))}
        </div>
      )}
    </TooltipContent>
  ) : null;

  if (viewMode === "icon") {
    const iconCardContent = (
      <div
        ref={(node) => {
          iconTileRef.current = node;
          dragRef?.(node);
        }}
        draggable={sortMode}
        onDragStart={sortMode ? onDragStart : undefined}
        onDragOver={sortMode ? onDragOver : undefined}
        onDragLeave={sortMode ? onDragLeave : undefined}
        onDrop={sortMode ? onDrop : undefined}
        onDragEnd={sortMode ? onDragEnd : undefined}
        className={`group relative flex flex-col items-center rounded-xl px-0.5 py-1 text-center ${
          sortMode
            ? "cursor-grab select-none transition-colors duration-150 active:cursor-grabbing"
            : "transition-all duration-[320ms] ease-[var(--ease-spring-bouncy)] hover:-translate-y-1.5 hover:scale-[1.05] has-[>a:active]:translate-y-0 has-[>a:active]:scale-[0.96] has-[>a:active]:duration-100"
        } ${
          isDragging
            ? "bg-accent-soft/35 opacity-35 ring-2 ring-accent/45"
            : ""
        } ${
          isDragOver ? "bg-accent-soft/40 ring-2 ring-accent/65" : ""
        } ${menuOpen ? "z-40" : "hover:z-30 focus-within:z-30"}`}
      >
        <a
          href={item.url}
          target={openInNewTab ? "_blank" : "_self"}
          rel={openInNewTab ? "noopener noreferrer" : undefined}
          draggable={false}
          onClick={(e) => {
            if (sortMode) e.preventDefault();
          }}
          className={`flex w-full min-w-0 flex-col items-center outline-none ${
            sortMode ? "pointer-events-none" : ""
          }`}
        >
          <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-surface p-1.5 shadow-xs shadow-slate-900/[0.06] transition-shadow duration-200 group-hover:shadow-md group-hover:shadow-slate-900/[0.1] dark:shadow-black/35 dark:group-hover:shadow-black/50">
            <SiteFavicon
              size="md"
              url={item.url}
              title={title}
              iconUrl={item.iconUrl}
              className="h-full w-full rounded-lg"
            />
            {isPrivate && !sortMode && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1 -left-1 flex h-4 w-4 scale-75 items-center justify-center rounded-full bg-accent-soft text-accent-text opacity-0 shadow-xs transition-all duration-200 ease-[var(--ease-spring-bouncy)] group-hover:scale-100 group-hover:opacity-100 group-focus-within:scale-100 group-focus-within:opacity-100"
              >
                <Lock className="h-2.5 w-2.5" />
              </span>
            )}
            {sortMode && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-white shadow-xs"
              >
                <GripVertical className="h-3 w-3" />
              </span>
            )}
          </div>
          <h3 className="mt-2 w-full truncate text-xs font-medium text-foreground transition group-hover:text-accent-text">
            {title}
          </h3>
        </a>

        {!sortMode && (
          <>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-hidden={menuOpen}
              tabIndex={menuOpen ? -1 : 0}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={t.actions.moreActions}
              className={`absolute -top-1.5 right-0 z-20 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-slate-200/90 bg-surface text-[11px] font-medium shadow-md shadow-slate-900/10 transition-all duration-[280ms] ease-[var(--ease-spring-bouncy)] active:scale-95 sm:h-7 sm:w-7 dark:border-white/12 dark:shadow-black/45 ${
                menuOpen
                  ? "pointer-events-none scale-75 opacity-0"
                  : "pointer-events-auto sm:pointer-events-none sm:group-hover:pointer-events-auto sm:group-focus-within:pointer-events-auto text-slate-500 hover:bg-surface-muted hover:text-foreground dark:text-slate-300 sm:-translate-y-2 sm:scale-75 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:scale-100 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:scale-100 sm:group-focus-within:opacity-100"
              }`}
            >
              <MoreHorizontal className={ICON_MENU_ICON_CLASS} />
            </button>

            <div
              role="menu"
              aria-hidden={!menuOpen}
              className="pointer-events-none absolute -top-1.5 right-0 z-20 flex flex-col items-end gap-1"
            >
              {mode === "hidden" ? (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    tabIndex={menuOpen ? 0 : -1}
                    onClick={() => {
                      onRestore?.(item.id);
                      setMenuOpen(false);
                    }}
                    className={`${ICON_MENU_ITEM_BASE_CLASS} text-slate-500 hover:bg-accent-soft hover:text-accent-text dark:text-slate-300 ${
                      menuOpen
                        ? "pointer-events-auto translate-y-0 scale-100 opacity-100 delay-0"
                        : "pointer-events-none -translate-y-2 scale-75 opacity-0 delay-0"
                    }`}
                  >
                    <RotateCcw className={ICON_MENU_ICON_CLASS} />
                    <ActionButtonLabel
                      label={t.actions.restoreItem}
                      alwaysShowOnMobile
                    />
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    tabIndex={menuOpen ? 0 : -1}
                    onClick={() => {
                      onPermanentDelete?.(item.id);
                      setMenuOpen(false);
                    }}
                    className={`${ICON_MENU_ITEM_BASE_CLASS} text-slate-500 hover:bg-red-500/12 hover:text-red-600 dark:text-slate-300 dark:hover:text-red-400 ${
                      menuOpen
                        ? "pointer-events-auto translate-y-0 scale-100 opacity-100 delay-[50ms]"
                        : "pointer-events-none -translate-y-2 scale-75 opacity-0 delay-0"
                    }`}
                  >
                    <Trash2 className={ICON_MENU_ICON_CLASS} />
                    <ActionButtonLabel
                      label={t.actions.permanentDelete}
                      alwaysShowOnMobile
                    />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    tabIndex={menuOpen ? 0 : -1}
                    onClick={() => {
                      onTogglePin?.(item.id);
                      setMenuOpen(false);
                    }}
                    className={`${ICON_MENU_ITEM_BASE_CLASS} ${
                      item.pinned
                        ? "border-accent/35 bg-accent-soft text-accent-text dark:border-accent/35"
                        : "text-slate-500 hover:bg-surface-muted hover:text-foreground dark:text-slate-300"
                    } ${
                      menuOpen
                        ? "pointer-events-auto translate-y-0 scale-100 opacity-100 delay-0"
                        : "pointer-events-none -translate-y-2 scale-75 opacity-0 delay-0"
                    }`}
                  >
                    <Pin className={ICON_MENU_ICON_CLASS} />
                    <ActionButtonLabel label={pinLabel} alwaysShowOnMobile />
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    tabIndex={menuOpen ? 0 : -1}
                    onClick={() => {
                      onEdit?.(item);
                      setMenuOpen(false);
                    }}
                    className={`${ICON_MENU_ITEM_BASE_CLASS} text-slate-500 hover:bg-surface-muted hover:text-foreground dark:text-slate-300 ${
                      menuOpen
                        ? "pointer-events-auto translate-y-0 scale-100 opacity-100 delay-[50ms]"
                        : "pointer-events-none -translate-y-2 scale-75 opacity-0 delay-0"
                    }`}
                  >
                    <Pencil className={ICON_MENU_ICON_CLASS} />
                    <ActionButtonLabel
                      label={t.actions.editItem}
                      alwaysShowOnMobile
                    />
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    tabIndex={menuOpen ? 0 : -1}
                    onClick={() => {
                      onHide?.(item.id);
                      setMenuOpen(false);
                    }}
                    className={`${ICON_MENU_ITEM_BASE_CLASS} text-slate-500 hover:bg-surface-muted hover:text-foreground dark:text-slate-300 ${
                      menuOpen
                        ? "pointer-events-auto translate-y-0 scale-100 opacity-100 delay-[100ms]"
                        : "pointer-events-none -translate-y-2 scale-75 opacity-0 delay-0"
                    }`}
                  >
                    <EyeOff className={ICON_MENU_ICON_CLASS} />
                    <ActionButtonLabel
                      label={t.actions.hideItem}
                      alwaysShowOnMobile
                    />
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    );

    if (!tooltipContent || sortMode) {
      return iconCardContent;
    }

    return (
      <Tooltip open={menuOpen ? false : undefined}>
        <TooltipTrigger asChild>{iconCardContent}</TooltipTrigger>
        {tooltipContent}
      </Tooltip>
    );
  }

  const cardContent = (
    <div
      ref={dragRef}
      draggable={sortMode}
      onDragStart={sortMode ? onDragStart : undefined}
      onDragOver={sortMode ? onDragOver : undefined}
      onDragLeave={sortMode ? onDragLeave : undefined}
      onDrop={sortMode ? onDrop : undefined}
      onDragEnd={sortMode ? onDragEnd : undefined}
      className={`group relative flex items-center rounded-xl bg-surface px-3 py-2.5 ${
        sortMode
          ? "cursor-grab select-none transition-colors duration-150 active:cursor-grabbing"
          : "transition-all duration-[320ms] ease-[var(--ease-spring-bouncy)] hover:z-30 hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-lg hover:shadow-slate-900/[0.08] focus-within:z-30 has-[>a:active]:translate-y-0 has-[>a:active]:scale-[0.98] has-[>a:active]:duration-100 dark:hover:shadow-black/40"
      } ${
        isDragging
          ? "bg-accent-soft/30 opacity-35 ring-2 ring-accent/45"
          : ""
      } ${isDragOver ? "ring-2 ring-accent/65" : ""}`}
    >
      {/* 卡片主体链接 */}
      <a
        href={item.url}
        target={openInNewTab ? "_blank" : "_self"}
        rel={openInNewTab ? "noopener noreferrer" : undefined}
        draggable={false}
        onClick={(e) => {
          if (sortMode) e.preventDefault();
        }}
        className={`flex min-w-0 flex-1 items-center gap-3 outline-none ${
          sortMode ? "pointer-events-none" : ""
        }`}
      >
        <SiteFavicon
          url={item.url}
          title={title}
          iconUrl={item.iconUrl}
          className={
            sortMode
              ? undefined
              : "transition-transform duration-[320ms] ease-[var(--ease-spring-bouncy)] group-hover:scale-110 group-hover:-rotate-3"
          }
        />

        <div className={`min-w-0 flex-1 ${sortMode ? "pr-6" : "pr-22 sm:pr-0"}`}>
          <div className="flex items-center">
            <h3 className="truncate text-sm font-semibold text-foreground transition group-hover:text-accent-text">
              {title}
            </h3>
            {isPrivate && !sortMode && (
              <span className="grid shrink-0 grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity,margin] duration-200 ease-[var(--ease-out-expo)] group-hover:ml-1.5 group-hover:grid-cols-[1fr] group-hover:opacity-100 group-focus-within:ml-1.5 group-focus-within:grid-cols-[1fr] group-focus-within:opacity-100">
                <span className="overflow-hidden">
                  <span className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-md bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent-text">
                    <Lock className="h-2.5 w-2.5 shrink-0" />
                    {t.filters.privateBadge}
                  </span>
                </span>
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>
      </a>

      {sortMode ? (
        <span
          aria-hidden="true"
          className="pointer-events-none flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text"
        >
          <GripVertical className="h-4 w-4" />
        </span>
      ) : (
        /* 快捷操作（桌面端悬停按顺序浮现于右上角边缘，悬停按钮展开文字标题） */
        <div className="absolute top-2 right-2 flex items-center gap-0.5 sm:bottom-auto sm:-top-4 sm:inset-x-0 sm:z-20 sm:justify-end sm:gap-1.5 sm:px-2 sm:pointer-events-none sm:group-hover:pointer-events-auto sm:group-focus-within:pointer-events-auto">
          {mode === "hidden" ? (
            <>
              <button
                type="button"
                onClick={() => onRestore?.(item.id)}
                aria-label={t.actions.restoreItem}
                className={`${ACTION_BUTTON_BASE_CLASS} ${ACTION_ENTER_CLASS} text-slate-500 hover:bg-accent-soft hover:text-accent-text dark:text-slate-300`}
              >
                <RotateCcw className={ACTION_ICON_CLASS} />
                <ActionButtonLabel label={t.actions.restoreItem} />
              </button>

              <button
                type="button"
                onClick={() => onPermanentDelete?.(item.id)}
                aria-label={t.actions.permanentDelete}
                className={`${ACTION_BUTTON_BASE_CLASS} ${ACTION_ENTER_CLASS} ${ACTION_DELAY_STEP_1} text-slate-500 hover:bg-red-500/12 hover:text-red-600 dark:text-slate-300 dark:hover:text-red-400`}
              >
                <Trash2 className={ACTION_ICON_CLASS} />
                <ActionButtonLabel label={t.actions.permanentDelete} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onTogglePin?.(item.id)}
                aria-label={pinLabel}
                className={`${ACTION_BUTTON_BASE_CLASS} ${ACTION_ENTER_CLASS} ${
                  item.pinned
                    ? "bg-accent-soft text-accent-text sm:border-accent/35 sm:bg-accent-soft dark:sm:border-accent/35"
                    : "text-slate-500 hover:bg-surface-muted hover:text-foreground dark:text-slate-300"
                }`}
              >
                <Pin className={ACTION_ICON_CLASS} />
                <ActionButtonLabel label={pinLabel} />
              </button>

              <button
                type="button"
                onClick={() => onEdit?.(item)}
                aria-label={t.actions.editItem}
                className={`${ACTION_BUTTON_BASE_CLASS} ${ACTION_ENTER_CLASS} ${ACTION_DELAY_STEP_1} text-slate-500 hover:bg-surface-muted hover:text-foreground dark:text-slate-300`}
              >
                <Pencil className={ACTION_ICON_CLASS} />
                <ActionButtonLabel label={t.actions.editItem} />
              </button>

              <button
                type="button"
                onClick={() => onHide?.(item.id)}
                aria-label={t.actions.hideItem}
                className={`${ACTION_BUTTON_BASE_CLASS} ${ACTION_ENTER_CLASS} ${ACTION_DELAY_STEP_2} text-slate-500 hover:bg-surface-muted hover:text-foreground dark:text-slate-300`}
              >
                <EyeOff className={ACTION_ICON_CLASS} />
                <ActionButtonLabel label={t.actions.hideItem} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );

  if (!tooltipContent || sortMode) {
    return cardContent;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{cardContent}</TooltipTrigger>
      {tooltipContent}
    </Tooltip>
  );
}
