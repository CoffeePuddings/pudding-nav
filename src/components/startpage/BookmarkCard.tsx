"use client";

import { EyeOff, Lock, Pencil, Pin, RotateCcw, Trash2 } from "lucide-react";
import type { NavItem } from "@/lib/data/schema";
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
  mode?: "normal" | "hidden";
  onTogglePin?: (id: string) => void;
  onEdit?: (item: NavItem) => void;
  onHide?: (id: string) => void;
  onRestore?: (id: string) => void;
  onPermanentDelete?: (id: string) => void;
}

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

function ActionButtonLabel({ label }: { label: string }) {
  return (
    <span className="hidden sm:grid sm:grid-cols-[0fr] sm:opacity-0 sm:transition-[grid-template-columns,opacity,margin] sm:duration-[220ms] sm:ease-[var(--ease-out-expo)] sm:group-hover/btn:ml-1.5 sm:group-hover/btn:grid-cols-[1fr] sm:group-hover/btn:opacity-100 sm:group-focus-visible/btn:ml-1.5 sm:group-focus-visible/btn:grid-cols-[1fr] sm:group-focus-visible/btn:opacity-100">
      <span className="overflow-hidden whitespace-nowrap">{label}</span>
    </span>
  );
}

export function BookmarkCard({
  item,
  openInNewTab,
  mode = "normal",
  onTogglePin,
  onEdit,
  onHide,
  onRestore,
  onPermanentDelete,
}: BookmarkCardProps) {
  const { t, localize } = useI18n();
  const title = localize(item.title);
  const description = localize(item.description);
  const subtitle = description || getHostname(item.url);
  const tags = item.tags.map((tag) => tag.trim()).filter(Boolean);
  const isPrivate = item.visibility === "private";

  const pinLabel = item.pinned ? t.actions.unpin : t.actions.pin;

  const cardContent = (
    <div className="group relative flex items-center rounded-xl bg-surface px-3 py-2.5 transition-all duration-[320ms] ease-[var(--ease-spring-bouncy)] hover:z-30 hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-lg hover:shadow-slate-900/[0.08] focus-within:z-30 active:translate-y-0 active:scale-[0.98] active:duration-100 dark:hover:shadow-black/40">
      {/* 卡片主体链接 */}
      <a
        href={item.url}
        target={openInNewTab ? "_blank" : "_self"}
        rel={openInNewTab ? "noopener noreferrer" : undefined}
        className="flex min-w-0 flex-1 items-center gap-3 outline-none"
      >
        <SiteFavicon
          url={item.url}
          title={title}
          iconUrl={item.iconUrl}
          className="transition-transform duration-[320ms] ease-[var(--ease-spring-bouncy)] group-hover:scale-110 group-hover:-rotate-3"
        />

        <div className="min-w-0 flex-1 pr-22 sm:pr-0">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-sm font-semibold text-foreground transition group-hover:text-accent-text">
              {title}
            </h3>
            {isPrivate && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent-text">
                <Lock className="h-2.5 w-2.5" />
                {t.filters.privateBadge}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>
      </a>

      {/* 快捷操作（桌面端悬停按顺序浮现于右上角边缘，悬停按钮展开文字标题） */}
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
    </div>
  );

  if (!description && tags.length === 0) {
    return cardContent;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{cardContent}</TooltipTrigger>
      <TooltipContent
        side="bottom"
        sideOffset={10}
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
    </Tooltip>
  );
}
