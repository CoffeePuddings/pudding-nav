"use client";

import { useMemo, useState } from "react";
import {
  ChevronRight,
  Compass,
  EyeOff,
  FolderPlus,
  LayoutGrid,
  Lock,
  PanelLeftClose,
  Pin,
  X,
} from "lucide-react";
import type { NavCategory } from "@/lib/data/schema";
import { buildCategoryTree } from "@/lib/data/category-tree";
import { useI18n } from "@/lib/i18n/context";
import { CategoryIcon } from "@/lib/icons";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type SpecialFilter = "all" | "pinned" | "private" | "hidden";

interface SidebarProps {
  categories: NavCategory[];
  selectedFilter: string | SpecialFilter;
  onSelectFilter: (filter: string | SpecialFilter) => void;
  counts: {
    all: number;
    pinned: number;
    privateOnly: number;
    hidden: number;
    byCategory: Record<string, number>;
  };
  desktopCollapsed: boolean;
  onToggleDesktopCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenManageCategories: () => void;
}

/**
 * 极简左侧边栏：
 * - 支持两级树形分类（带 Radix Collapsible 丝滑折叠动效与聚合计数）
 * - 底部保留简洁独立的「已隐藏」书签管理入口
 * - 桌面端支持平滑收起/展开，移动端使用 Radix Sheet 抽屉
 */
export function Sidebar({
  categories,
  selectedFilter,
  onSelectFilter,
  counts,
  desktopCollapsed,
  onToggleDesktopCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenManageCategories,
}: SidebarProps) {
  const { t, localize } = useI18n();
  const [expandedOverrides, setExpandedOverrides] = useState<
    Record<string, boolean>
  >({});

  const categoryTree = useMemo(
    () => buildCategoryTree(categories),
    [categories]
  );

  const firstRootWithChildrenId = useMemo(
    () =>
      categoryTree.roots.find(
        (root) => (categoryTree.childrenByParent.get(root.id)?.length ?? 0) > 0
      )?.id,
    [categoryTree]
  );

  const activeParentId =
    categoryTree.categoryById.get(selectedFilter)?.parentId;

  const isParentExpanded = (parentId: string) =>
    expandedOverrides[parentId] ??
    (parentId === firstRootWithChildrenId || parentId === activeParentId);

  const handleSelect = (filter: string | SpecialFilter) => {
    onSelectFilter(filter);
    onCloseMobile();
  };

  const handleSelectParent = (parentId: string, hasChildren: boolean) => {
    if (hasChildren) {
      setExpandedOverrides((prev) => ({ ...prev, [parentId]: true }));
    }
    handleSelect(parentId);
  };

  const navItemClass = (active: boolean) =>
    `flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
      active
        ? "bg-accent-soft font-semibold text-accent-text"
        : "font-medium text-slate-600 hover:bg-surface-muted hover:text-foreground dark:text-slate-400 dark:hover:text-slate-100"
    }`;

  const renderSidebarBody = (isMobileDrawer: boolean) => (
    <>
      {/* 品牌标识与收起/关闭按钮 */}
      <div className="flex items-center justify-between gap-2 pb-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
            <Compass className="h-5 w-5" />
          </div>
          <span className="truncate text-base font-bold tracking-tight text-foreground">
            {t.app.name}
          </span>
        </div>

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t.actions.closeMenu}
            className="cursor-pointer rounded-lg bg-surface-muted p-1.5 text-slate-600 transition hover:bg-surface-hover dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleDesktopCollapse}
                aria-label={t.actions.collapseSidebar}
                className="hidden cursor-pointer rounded-lg bg-surface-muted/70 p-1.5 text-slate-600 transition hover:bg-surface-muted hover:text-foreground dark:text-slate-300 lg:inline-flex"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {t.actions.collapseSidebar}
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {/* 导航分类列表（支持二级树形折叠） */}
      <nav
        aria-label={t.actions.navigation}
        className="no-scrollbar flex-1 space-y-5 overflow-y-auto py-2"
      >
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => handleSelect("all")}
            className={navItemClass(selectedFilter === "all")}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <LayoutGrid className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.filters.all}</span>
            </span>
            <span className="font-mono text-xs opacity-70">{counts.all}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect("pinned")}
            className={navItemClass(selectedFilter === "pinned")}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Pin className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.filters.pinnedOnly}</span>
            </span>
            <span className="font-mono text-xs opacity-70">
              {counts.pinned}
            </span>
          </button>

          {counts.privateOnly > 0 && (
            <button
              type="button"
              onClick={() => handleSelect("private")}
              className={navItemClass(selectedFilter === "private")}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Lock className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.filters.privateOnly}</span>
              </span>
              <span className="font-mono text-xs opacity-70">
                {counts.privateOnly}
              </span>
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-3 pb-1">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              {t.actions.navigation}
            </p>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile();
                    onOpenManageCategories();
                  }}
                  aria-label={t.actions.manageCategories}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-surface-muted hover:text-accent-text dark:text-slate-500"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {t.actions.manageCategories}
              </TooltipContent>
            </Tooltip>
          </div>
          {categoryTree.roots.map((root) => {
            const children = categoryTree.childrenByParent.get(root.id) ?? [];
            const hasChildren = children.length > 0;
            const expanded = hasChildren && isParentExpanded(root.id);
            const aggregatedCount =
              (counts.byCategory[root.id] ?? 0) +
              children.reduce(
                (sum, child) => sum + (counts.byCategory[child.id] ?? 0),
                0
              );
            const isRootSelected = selectedFilter === root.id;

            if (!hasChildren) {
              return (
                <button
                  key={root.id}
                  type="button"
                  onClick={() => handleSelect(root.id)}
                  className={navItemClass(isRootSelected)}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CategoryIcon
                      name={root.icon}
                      className="h-4 w-4 shrink-0"
                    />
                    <span className="truncate">{localize(root.name)}</span>
                  </span>
                  <span className="font-mono text-xs opacity-70">
                    {aggregatedCount}
                  </span>
                </button>
              );
            }

            return (
              <Collapsible
                key={root.id}
                open={expanded}
                onOpenChange={(nextOpen) =>
                  setExpandedOverrides((prev) => ({
                    ...prev,
                    [root.id]: nextOpen,
                  }))
                }
              >
                <div
                  className={`flex w-full items-center rounded-xl transition ${
                    isRootSelected
                      ? "bg-accent-soft font-semibold text-accent-text"
                      : "font-medium text-slate-600 hover:bg-surface-muted hover:text-foreground dark:text-slate-400 dark:hover:text-slate-100"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectParent(root.id, true)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 py-2.5 pr-1 pl-3 text-left text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <CategoryIcon
                        name={root.icon}
                        className="h-4 w-4 shrink-0"
                      />
                      <span className="truncate">{localize(root.name)}</span>
                    </span>
                    <span className="font-mono text-xs opacity-70">
                      {aggregatedCount}
                    </span>
                  </button>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <CollapsibleTrigger asChild>
                        <button
                          type="button"
                          aria-label={
                            expanded
                              ? t.actions.collapseSubcategories
                              : t.actions.expandSubcategories
                          }
                          className={`mr-1.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg transition ${
                            isRootSelected
                              ? "text-accent-text/80 hover:bg-accent/15 hover:text-accent-text"
                              : "text-slate-400 hover:bg-surface-hover hover:text-foreground dark:text-slate-500"
                          }`}
                        >
                          <ChevronRight
                            className={`h-3.5 w-3.5 transition-transform duration-200 ${
                              expanded ? "rotate-90" : ""
                            }`}
                          />
                        </button>
                      </CollapsibleTrigger>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      {expanded
                        ? t.actions.collapseSubcategories
                        : t.actions.expandSubcategories}
                    </TooltipContent>
                  </Tooltip>
                </div>

                <CollapsibleContent>
                  <div className="mt-1 space-y-1">
                    {children.map((child) => {
                      const isChildSelected = selectedFilter === child.id;
                      const childCount = counts.byCategory[child.id] ?? 0;
                      return (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => handleSelect(child.id)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl py-2 pr-3 pl-7 text-[13px] transition ${
                            isChildSelected
                              ? "bg-accent-soft font-semibold text-accent-text"
                              : "font-medium text-slate-500 hover:bg-surface-muted hover:text-foreground dark:text-slate-400 dark:hover:text-slate-100"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
                                isChildSelected
                                  ? "bg-accent"
                                  : "bg-slate-400/70 dark:bg-slate-500"
                              }`}
                            />
                            <span className="truncate">
                              {localize(child.name)}
                            </span>
                          </span>
                          <span className="font-mono text-xs opacity-70">
                            {childCount}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            );
          })}
        </div>
      </nav>

      {/* 底部独立「已隐藏」入口 */}
      <div className="pt-3">
        <button
          type="button"
          onClick={() => handleSelect("hidden")}
          className={navItemClass(selectedFilter === "hidden")}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <EyeOff className="h-4 w-4 shrink-0" />
            <span className="truncate">{t.filters.hiddenOnly}</span>
          </span>
          <span className="font-mono text-xs opacity-70">{counts.hidden}</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* 桌面端固定左侧边栏（支持平滑收起/展开） */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 bg-surface transition-[width] duration-[280ms] ease-[var(--ease-out-expo)] lg:flex ${
          desktopCollapsed ? "w-0 overflow-hidden" : "w-60 overflow-hidden"
        }`}
      >
        <div
          aria-hidden={desktopCollapsed}
          className={`flex h-full w-60 shrink-0 flex-col p-4 transition-all duration-[240ms] ease-[var(--ease-out-expo)] ${
            desktopCollapsed
              ? "pointer-events-none -translate-x-4 opacity-0"
              : "translate-x-0 opacity-100"
          }`}
        >
          {renderSidebarBody(false)}
        </div>
      </aside>

      {/* 移动端抽屉式侧边栏（基于 Radix Sheet） */}
      <Sheet
        open={mobileOpen}
        onOpenChange={(open) => {
          if (!open) onCloseMobile();
        }}
      >
        <SheetContent className="lg:hidden">
          <SheetTitle className="sr-only">{t.actions.navigation}</SheetTitle>
          {renderSidebarBody(true)}
        </SheetContent>
      </Sheet>
    </>
  );
}
