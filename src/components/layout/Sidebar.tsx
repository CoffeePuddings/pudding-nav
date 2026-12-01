"use client";

import { useMemo, useRef, useState, type DragEvent } from "react";
import Image from "next/image";
import {
  ArrowUpDown,
  Check,
  ChevronRight,
  EyeOff,
  FolderPlus,
  GripVertical,
  LayoutGrid,
  Lock,
  PanelLeftClose,
  Pin,
  X,
} from "lucide-react";
import type { NavCategory } from "@/lib/data/schema";
import { buildCategoryTree } from "@/lib/data/category-tree";
import { useI18n } from "@/lib/i18n/context";
import { useFlipLayout } from "@/hooks/useFlipLayout";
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
  onReorderCategories: (orderedIds: string[]) => Promise<void>;
}

interface DraggedCategoryState {
  id: string;
  parentId: string | null;
}

/**
 * 在同级分类 ID 数组中将 `sourceId` 移动至 `targetId` 所在位置，用于实时拖拽预览排序。
 */
function reorderIdList(
  ids: string[],
  sourceId: string,
  targetId: string
): string[] | null {
  const fromIndex = ids.indexOf(sourceId);
  const toIndex = ids.indexOf(targetId);
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
    return null;
  }
  const next = [...ids];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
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
  onReorderCategories,
}: SidebarProps) {
  const { t, localize } = useI18n();
  const [expandedOverrides, setExpandedOverrides] = useState<
    Record<string, boolean>
  >({});
  const [sortMode, setSortMode] = useState(false);
  const [previewCategories, setPreviewCategories] = useState<
    NavCategory[] | null
  >(null);
  const [draggedCat, setDraggedCat] = useState<DraggedCategoryState | null>(
    null
  );
  const lastSwapRef = useRef<{ targetId: string; at: number } | null>(null);
  const latestSiblingOrderRef = useRef<string[] | null>(null);

  const effectiveCategories = previewCategories ?? categories;

  const categoryTree = useMemo(
    () => buildCategoryTree(effectiveCategories),
    [effectiveCategories]
  );

  const categoryLayoutKey = useMemo(
    () =>
      effectiveCategories.map((c) => `${c.id}:${c.sortOrder}`).join("|"),
    [effectiveCategories]
  );

  const { registerElement, capture } = useFlipLayout(categoryLayoutKey, {
    duration: 200,
  });

  const firstRootWithChildrenId = useMemo(
    () =>
      categoryTree.roots.find(
        (root) => (categoryTree.childrenByParent.get(root.id)?.length ?? 0) > 0
      )?.id,
    [categoryTree]
  );

  const activeParentId =
    categoryTree.categoryById.get(selectedFilter)?.parentId;

  /**
   * 判断一级分类在侧边栏是否展开（用户手动操作优先，默认展开首个子分类父级及当前激活项的父级）。
   */
  const isParentExpanded = (parentId: string) =>
    expandedOverrides[parentId] ??
    (parentId === firstRootWithChildrenId || parentId === activeParentId);

  /**
   * 选中目标导航筛选项并关闭移动端抽屉菜单。
   */
  const handleSelect = (filter: string | SpecialFilter) => {
    onSelectFilter(filter);
    onCloseMobile();
  };

  /**
   * 点击一级分类时：若有子分类则自动展开之，同时切换当前内容区筛选状态。
   */
  const handleSelectParent = (parentId: string, hasChildren: boolean) => {
    if (hasChildren) {
      setExpandedOverrides((prev) => ({ ...prev, [parentId]: true }));
    }
    handleSelect(parentId);
  };

  /**
   * 清空侧边栏分类拖拽期间的临时预览状态与节流缓存。
   */
  const resetDragState = () => {
    setDraggedCat(null);
    setPreviewCategories(null);
    lastSwapRef.current = null;
    latestSiblingOrderRef.current = null;
  };

  /**
   * 结束拖拽时清理预览状态，并将最终同级分类顺序持久化提交到父级仓库。
   */
  const commitCategoryDrag = () => {
    const orderedIds = latestSiblingOrderRef.current;
    resetDragState();
    if (orderedIds && orderedIds.length > 0) {
      void onReorderCategories(orderedIds);
    }
  };

  /**
   * 开始拖拽分类项时记录被拖拽节点及所属父级，防止跨层级错位排序。
   */
  const handleCategoryDragStart = (
    event: DragEvent<HTMLElement>,
    id: string,
    parentId: string | null
  ) => {
    if (!sortMode) return;
    event.stopPropagation();
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
    setPreviewCategories(categories);
    setDraggedCat({ id, parentId });
    lastSwapRef.current = null;
    latestSiblingOrderRef.current = null;
  };

  /**
   * 拖拽悬停到同级分类上方时触发 FLIP 坐标捕获，并实时更新本地预览排序。
   */
  const handleCategoryDragOver = (
    event: DragEvent<HTMLElement>,
    targetId: string,
    targetParentId: string | null,
    siblingIds: string[]
  ) => {
    if (!sortMode || !draggedCat || draggedCat.parentId !== targetParentId) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    if (draggedCat.id === targetId) {
      return;
    }

    const now = event.timeStamp;
    if (lastSwapRef.current && now - lastSwapRef.current.at < 230) {
      return;
    }

    const nextIds = reorderIdList(siblingIds, draggedCat.id, targetId);
    if (!nextIds) return;

    capture();
    lastSwapRef.current = { targetId, at: now };
    latestSiblingOrderRef.current = nextIds;

    const orderMap = new Map(nextIds.map((id, idx) => [id, (idx + 1) * 10]));
    setPreviewCategories((prev) =>
      (prev ?? categories).map((cat) =>
        orderMap.has(cat.id)
          ? { ...cat, sortOrder: orderMap.get(cat.id)! }
          : cat
      )
    );
  };

  /**
   * 放置到同级目标分类上时立即确认提交新排序。
   */
  const handleCategoryDrop = (
    event: DragEvent<HTMLElement>,
    targetParentId: string | null
  ) => {
    if (!sortMode || !draggedCat) return;
    if (draggedCat.parentId !== targetParentId) return;
    event.preventDefault();
    event.stopPropagation();
    commitCategoryDrag();
  };

  /**
   * 根据导航条目是否选中返回对应的 Tailwind 样式类名。
   */
  const navItemClass = (active: boolean) =>
    `flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
      active
        ? "bg-accent-soft font-semibold text-accent-text"
        : "font-medium text-slate-600 hover:bg-surface-muted hover:text-foreground dark:text-slate-400 dark:hover:text-slate-100"
    }`;

  /**
   * 渲染侧边栏内部完整导航体（在桌面固定栏与移动端 Sheet 抽屉间复用）。
   */
  const renderSidebarBody = (isMobileDrawer: boolean) => (
    <>
      {/* 品牌标识与收起/关闭按钮 */}
      <div className="flex items-center justify-between gap-2 pb-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Image
            src="/logo/logo-128.png"
            alt={t.app.name}
            width={36}
            height={36}
            priority
            className="h-9 w-9 shrink-0 rounded-xl object-contain"
          />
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
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      setSortMode((prev) => !prev);
                      resetDragState();
                    }}
                    aria-label={
                      sortMode
                        ? t.actions.doneSorting
                        : t.actions.sortCategories
                    }
                    aria-pressed={sortMode}
                    className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg transition ${
                      sortMode
                        ? "bg-accent text-white hover:bg-accent-hover"
                        : "text-slate-400 hover:bg-surface-muted hover:text-accent-text dark:text-slate-500"
                    }`}
                  >
                    {sortMode ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {sortMode ? t.actions.doneSorting : t.actions.sortCategories}
                </TooltipContent>
              </Tooltip>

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
          </div>

          {sortMode && (
            <p className="mx-1 rounded-lg bg-accent-soft px-2.5 py-1.5 text-[11px] font-medium text-accent-text animate-ui-fade-in">
              {t.actions.categorySortHint}
            </p>
          )}

          {categoryTree.roots.map((root) => {
            const rootIds = categoryTree.roots.map((item) => item.id);
            const children = categoryTree.childrenByParent.get(root.id) ?? [];
            const childIds = children.map((item) => item.id);
            const hasChildren = children.length > 0;
            const expanded = hasChildren && isParentExpanded(root.id);
            const aggregatedCount =
              (counts.byCategory[root.id] ?? 0) +
              children.reduce(
                (sum, child) => sum + (counts.byCategory[child.id] ?? 0),
                0
              );
            const isRootSelected = selectedFilter === root.id;
            const isRootDragging = draggedCat?.id === root.id;

            if (!hasChildren) {
              return (
                <button
                  key={root.id}
                  ref={registerElement(root.id)}
                  type="button"
                  draggable={sortMode}
                  onDragStart={(e) => handleCategoryDragStart(e, root.id, null)}
                  onDragOver={(e) =>
                    handleCategoryDragOver(e, root.id, null, rootIds)
                  }
                  onDrop={(e) => handleCategoryDrop(e, null)}
                  onDragEnd={commitCategoryDrag}
                  onClick={() => {
                    if (!sortMode) handleSelect(root.id);
                  }}
                  className={`${navItemClass(isRootSelected)} ${
                    sortMode ? "cursor-grab active:cursor-grabbing" : ""
                  } ${
                    isRootDragging ? "bg-accent-soft/75 opacity-60" : ""
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {sortMode && (
                      <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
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
              <div key={root.id} ref={registerElement(root.id)}>
                <Collapsible
                  open={expanded}
                  onOpenChange={(nextOpen) =>
                    setExpandedOverrides((prev) => ({
                      ...prev,
                      [root.id]: nextOpen,
                    }))
                  }
                >
                  <div
                    draggable={sortMode}
                    onDragStart={(e) =>
                      handleCategoryDragStart(e, root.id, null)
                    }
                    onDragOver={(e) =>
                      handleCategoryDragOver(e, root.id, null, rootIds)
                    }
                    onDrop={(e) => handleCategoryDrop(e, null)}
                    onDragEnd={commitCategoryDrag}
                    className={`flex w-full items-center rounded-xl transition ${
                      isRootSelected
                        ? "bg-accent-soft font-semibold text-accent-text"
                        : "font-medium text-slate-600 hover:bg-surface-muted hover:text-foreground dark:text-slate-400 dark:hover:text-slate-100"
                    } ${sortMode ? "cursor-grab active:cursor-grabbing" : ""} ${
                      isRootDragging ? "bg-accent-soft/75 opacity-60" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!sortMode) handleSelectParent(root.id, true);
                      }}
                      className={`flex min-w-0 flex-1 items-center justify-between gap-2 py-2.5 pr-1 pl-3 text-left text-sm ${
                        sortMode
                          ? "cursor-grab active:cursor-grabbing"
                          : "cursor-pointer"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {sortMode && (
                          <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        )}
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
                        const isChildDragging = draggedCat?.id === child.id;

                        return (
                          <button
                            key={child.id}
                            ref={registerElement(child.id)}
                            type="button"
                            draggable={sortMode}
                            onDragStart={(e) =>
                              handleCategoryDragStart(e, child.id, root.id)
                            }
                            onDragOver={(e) =>
                              handleCategoryDragOver(
                                e,
                                child.id,
                                root.id,
                                childIds
                              )
                            }
                            onDrop={(e) => handleCategoryDrop(e, root.id)}
                            onDragEnd={commitCategoryDrag}
                            onClick={() => {
                              if (!sortMode) handleSelect(child.id);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl py-2 pr-3 pl-7 text-[13px] transition ${
                              isChildSelected
                                ? "bg-accent-soft font-semibold text-accent-text"
                                : "font-medium text-slate-500 hover:bg-surface-muted hover:text-foreground dark:text-slate-400 dark:hover:text-slate-100"
                            } ${
                              sortMode
                                ? "cursor-grab active:cursor-grabbing"
                                : "cursor-pointer"
                            } ${
                              isChildDragging
                                ? "bg-accent-soft/75 opacity-60"
                                : ""
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              {sortMode ? (
                                <GripVertical className="h-3 w-3 shrink-0 text-slate-400" />
                              ) : (
                                <span
                                  aria-hidden="true"
                                  className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
                                    isChildSelected
                                      ? "bg-accent"
                                      : "bg-slate-400/70 dark:bg-slate-500"
                                  }`}
                                />
                              )}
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
              </div>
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
      {/* 桌面端固定左侧边栏（透明底色融入画布，支持平滑收起/展开） */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 bg-transparent transition-[width] duration-[280ms] ease-[var(--ease-out-expo)] lg:flex ${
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
