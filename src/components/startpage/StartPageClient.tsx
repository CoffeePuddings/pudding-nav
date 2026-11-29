"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  ChevronRight,
  Compass,
  EyeOff,
  LayoutGrid,
  LayoutList,
  Menu,
  PanelLeftOpen,
  Pin,
} from "lucide-react";
import type {
  LocalizedText,
  NavCategory,
  NavDataset,
  NavItem,
  ViewMode,
} from "@/lib/data/schema";
import { buildCategoryTree } from "@/lib/data/category-tree";
import { useI18n } from "@/lib/i18n/context";
import { CategoryIcon } from "@/lib/icons";
import { useNavStore } from "@/hooks/useNavStore";
import { Sidebar, type SpecialFilter } from "@/components/layout/Sidebar";
import { FloatingActionDock } from "@/components/layout/FloatingActionDock";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SearchBar } from "./SearchBar";
import { BookmarkCard } from "./BookmarkCard";
import { AddBookmarkModal } from "./AddBookmarkModal";
import { ManageCategoriesModal } from "./ManageCategoriesModal";
import { DataMigrationModal } from "./DataMigrationModal";

interface StartPageClientProps {
  initialSeed: NavDataset;
}

// 分钟级外部订阅时钟，既避免 hydration mismatch 又符合 React 19 最佳实践
let currentMinuteTimestamp = Date.now();
const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  if (!clockTimer && typeof window !== "undefined") {
    currentMinuteTimestamp = Date.now();
    clockTimer = setInterval(() => {
      currentMinuteTimestamp = Date.now();
      clockListeners.forEach((cb) => cb());
    }, 30_000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

function getClientClockSnapshot(): number | null {
  return currentMinuteTimestamp;
}

function getServerClockSnapshot(): number | null {
  return null;
}

const BOOKMARK_CARD_GRID_CLASS =
  "grid grid-cols-1 gap-3.5 sm:gap-4 @sm:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4 @6xl:grid-cols-5";

const BOOKMARK_ICON_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-x-1.5 gap-y-2 sm:grid-cols-[repeat(auto-fill,minmax(76px,1fr))] sm:gap-x-1.5 sm:gap-y-2.5";

function extractAllLocalizedValues(text: LocalizedText | undefined): string {
  if (!text) return "";
  if (typeof text === "string") return text;
  return [text["zh-CN"], text.en, text.ja].filter(Boolean).join(" ");
}

function matchesSearchTokens(item: NavItem, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const haystack = [
    extractAllLocalizedValues(item.title),
    extractAllLocalizedValues(item.description),
    item.url,
    ...item.tags,
  ]
    .join(" ")
    .toLowerCase();

  return tokens.every((token) => haystack.includes(token));
}

export function StartPageClient({ initialSeed }: StartPageClientProps) {
  const { locale, t, localize } = useI18n();
  const {
    categories,
    items,
    hiddenItems,
    preferences,
    isHydrated,
    addCategory,
    deleteCategory,
    addItem,
    updateItem,
    hideItem,
    restoreItem,
    permanentlyDeleteItem,
    togglePin,
    setDefaultSearchEngine,
    setAccentTheme,
    setViewMode,
    setSectionViewMode,
    toggleSidebarCollapsed,
    exportJson,
    importJson,
    resetLocalData,
  } = useNavStore(initialSeed);

  const [query, setQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<string | SpecialFilter>(
    "all"
  );
  const [groupSubFilters, setGroupSubFilters] = useState<
    Record<string, string>
  >({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NavItem | null>(null);
  const [isManageCategoriesOpen, setIsManageCategoriesOpen] = useState(false);
  const [isMigrationOpen, setIsMigrationOpen] = useState(false);
  const [pendingPermanentDeleteItem, setPendingPermanentDeleteItem] =
    useState<NavItem | null>(null);

  // 水合完成后再同步主题色到根元素，避免覆盖 <head> 内联脚本的预设值
  useEffect(() => {
    if (!isHydrated) return;
    document.documentElement.dataset.accent = preferences.accentTheme;
  }, [isHydrated, preferences.accentTheme]);

  const nowTs = useSyncExternalStore(
    subscribeClock,
    getClientClockSnapshot,
    getServerClockSnapshot
  );

  const clockDisplay = useMemo(() => {
    if (nowTs === null) return null;
    const date = new Date(nowTs);
    const hour = date.getHours();
    const greeting =
      hour < 12
        ? t.greetings.morning
        : hour < 18
          ? t.greetings.afternoon
          : t.greetings.evening;

    const time = new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);

    const dateLabel = new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      weekday: "short",
    }).format(date);

    return { time, dateLabel, greeting };
  }, [nowTs, locale, t.greetings]);

  const categoryTree = useMemo(
    () => buildCategoryTree(categories),
    [categories]
  );

  // 统计各分类与特殊视图数量（用于侧边栏计数）
  const counts = useMemo(() => {
    const byCategory: Record<string, number> = {};
    let pinned = 0;
    let privateOnly = 0;

    for (const item of items) {
      byCategory[item.categoryId] = (byCategory[item.categoryId] ?? 0) + 1;
      if (item.pinned) pinned += 1;
      if (item.visibility === "private") privateOnly += 1;
    }

    return {
      all: items.length,
      pinned,
      privateOnly,
      hidden: hiddenItems.length,
      byCategory,
    };
  }, [items, hiddenItems]);

  const isLocalSearch = preferences.defaultSearchEngine === "local";
  const isActivelyLocalSearching = isLocalSearch && query.trim().length > 0;

  const searchTokens = useMemo(() => {
    const normalized = isLocalSearch ? query.trim().toLowerCase() : "";
    return normalized ? normalized.split(/\s+/).filter(Boolean) : [];
  }, [isLocalSearch, query]);

  // 当前选中分类及其下属子分类 ID 集合
  const selectedSubtreeIds = useMemo(() => {
    if (
      selectedFilter === "all" ||
      selectedFilter === "pinned" ||
      selectedFilter === "private" ||
      selectedFilter === "hidden"
    ) {
      return null;
    }
    const children = categoryTree.childrenByParent.get(selectedFilter) ?? [];
    return new Set([selectedFilter, ...children.map((c) => c.id)]);
  }, [selectedFilter, categoryTree]);

  // 实时分类筛选（兼容一级聚合与二级精准筛选）+ 仅在站内搜索模式下启用全语言多关键词检索
  const filteredItems = useMemo(() => {
    if (selectedFilter === "hidden") return [];

    return items.filter((item) => {
      if (selectedFilter === "pinned" && !item.pinned) return false;
      if (selectedFilter === "private" && item.visibility !== "private")
        return false;
      if (selectedSubtreeIds && !selectedSubtreeIds.has(item.categoryId)) {
        return false;
      }
      return matchesSearchTokens(item, searchTokens);
    });
  }, [items, selectedFilter, selectedSubtreeIds, searchTokens]);

  const filteredHiddenItems = useMemo(() => {
    if (selectedFilter !== "hidden") return [];
    return hiddenItems.filter((item) =>
      matchesSearchTokens(item, searchTokens)
    );
  }, [hiddenItems, selectedFilter, searchTokens]);

  const showGroupedByCategory =
    selectedFilter === "all" && !isActivelyLocalSearching;

  const handleLocalSubmit = () => {
    if (!isLocalSearch || !query.trim()) return;
    const pool =
      selectedFilter === "hidden" ? filteredHiddenItems : filteredItems;
    if (pool.length === 0) return;

    const targetUrl = pool[0].url;
    if (preferences.openInNewTab) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = targetUrl;
    }
  };

  const pinnedItems = useMemo(
    () => items.filter((item) => item.pinned),
    [items]
  );

  const selectedCategory = categoryTree.categoryById.get(selectedFilter);
  const selectedParent = selectedCategory?.parentId
    ? categoryTree.categoryById.get(selectedCategory.parentId)
    : undefined;
  const selectedCategoryChildren = selectedCategory
    ? categoryTree.childrenByParent.get(selectedCategory.id) ?? []
    : [];

  const getSectionViewMode = (sectionKey: string): ViewMode => {
    const explicit = preferences.sectionViewModes?.[sectionKey];
    if (explicit) return explicit;
    if (sectionKey === "pinned") return "icon";
    return preferences.viewMode;
  };

  const getBookmarkGridClass = (mode: ViewMode): string =>
    mode === "icon" ? BOOKMARK_ICON_GRID_CLASS : BOOKMARK_CARD_GRID_CLASS;

  const pinnedViewMode = getSectionViewMode("pinned");
  const hiddenViewMode = getSectionViewMode("hidden");

  const viewKey = `${selectedFilter}:${isActivelyLocalSearching ? "searching" : "browse"}`;

  const renderViewModeToggle = (sectionKey: string, currentMode: ViewMode) => {
    const options = [
      { mode: "card" as const, label: t.actions.viewCard, Icon: LayoutList },
      { mode: "icon" as const, label: t.actions.viewIcon, Icon: LayoutGrid },
    ];
    return (
      <div
        role="group"
        aria-label={t.actions.viewMode}
        className="inline-flex shrink-0 items-center gap-0.5 rounded-lg bg-surface p-0.5"
      >
        {options.map(({ mode, label, Icon }) => {
          const active = currentMode === mode;
          return (
            <Tooltip key={mode}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => void setSectionViewMode(sectionKey, mode)}
                  aria-label={label}
                  aria-pressed={active}
                  className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md transition ${
                    active
                      ? "bg-accent-soft text-accent-text"
                      : "text-slate-400 hover:bg-surface-muted hover:text-foreground dark:text-slate-500"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">{label}</TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    );
  };

  const subPillClass = (active: boolean) =>
    `cursor-pointer rounded-lg px-2.5 py-1 text-xs transition ${
      active
        ? "bg-accent-soft font-semibold text-accent-text"
        : "bg-surface font-medium text-slate-600 hover:bg-surface-muted hover:text-foreground dark:text-slate-300"
    }`;

  const renderSubcategoryPills = (
    rootId: string,
    children: typeof selectedCategoryChildren,
    activeSubId: string
  ) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() =>
          setGroupSubFilters((prev) => ({
            ...prev,
            [rootId]: "all",
          }))
        }
        className={subPillClass(activeSubId === "all")}
      >
        {t.filters.all}
      </button>
      {children.map((child) => {
        const childDesc = localize(child.description);
        const pillButton = (
          <button
            key={child.id}
            type="button"
            onClick={() =>
              setGroupSubFilters((prev) => ({
                ...prev,
                [rootId]: child.id,
              }))
            }
            className={subPillClass(activeSubId === child.id)}
          >
            {localize(child.name)}
          </button>
        );

        if (!childDesc) {
          return pillButton;
        }

        return (
          <Tooltip key={child.id}>
            <TooltipTrigger asChild>{pillButton}</TooltipTrigger>
            <TooltipContent
              side="top"
              className="max-w-[260px] whitespace-normal break-words"
            >
              {childDesc}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );

  const renderRootCategoryHeader = (
    category: NavCategory,
    children: NavCategory[],
    activeSubId: string,
    currentMode: ViewMode
  ) => {
    const categoryDesc = localize(category.description);
    const headingEl = (
      <div className="inline-flex items-center gap-2">
        <CategoryIcon
          name={category.icon}
          className="h-4 w-4 shrink-0 text-accent-text"
        />
        <h2 className="text-sm font-bold tracking-wide text-foreground sm:text-base">
          {localize(category.name)}
        </h2>
      </div>
    );

    const titleBlock = categoryDesc ? (
      <Tooltip>
        <TooltipTrigger asChild>{headingEl}</TooltipTrigger>
        <TooltipContent
          side="top"
          align="start"
          className="max-w-[280px] whitespace-normal break-words"
        >
          {categoryDesc}
        </TooltipContent>
      </Tooltip>
    ) : (
      headingEl
    );

    if (children.length > 0) {
      return (
        <div className="space-y-2.5">
          {titleBlock}
          <div className="flex items-start justify-between gap-3 sm:items-center">
            {renderSubcategoryPills(category.id, children, activeSubId)}
            {renderViewModeToggle(category.id, currentMode)}
          </div>
        </div>
      );
    }

    return (
      <div className="flex items-start justify-between gap-3 sm:items-center">
        {titleBlock}
        {renderViewModeToggle(category.id, currentMode)}
      </div>
    );
  };

  const isRootCategoryView =
    !isActivelyLocalSearching &&
    Boolean(
      selectedCategory && !selectedParent && selectedCategoryChildren.length > 0
    );

  const activeRootSubId = (() => {
    if (!isRootCategoryView || !selectedCategory) return "all";
    const raw = groupSubFilters[selectedCategory.id] ?? "all";
    return raw !== "all" &&
      selectedCategoryChildren.some((c) => c.id === raw)
      ? raw
      : "all";
  })();

  const displayedCategoryItems =
    isRootCategoryView && activeRootSubId !== "all"
      ? filteredItems.filter((item) => item.categoryId === activeRootSubId)
      : filteredItems;

  const emptyState = (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-surface px-6 py-14 text-center">
      <Compass className="h-10 w-10 text-accent-text/75" />
      <h3 className="mt-3 text-sm font-semibold text-foreground sm:text-base">
        {t.filters.emptyTitle}
      </h3>
      <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
        {t.filters.emptyDesc}
      </p>
    </div>
  );

  const handleConfirmPermanentDelete = async () => {
    if (!pendingPermanentDeleteItem) return;
    await permanentlyDeleteItem(pendingPermanentDeleteItem.id);
    setPendingPermanentDeleteItem(null);
  };

  const handleDeleteCategory = async (id: string) => {
    const deletedIds = new Set([id]);
    for (const child of categoryTree.childrenByParent.get(id) ?? []) {
      deletedIds.add(child.id);
    }
    await deleteCategory(id);
    if (deletedIds.has(selectedFilter)) {
      setSelectedFilter("all");
    }
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setIsAddOpen(true);
  };

  const handleEditItem = (item: NavItem) => {
    setEditingItem(item);
    setIsAddOpen(true);
  };

  const handleCloseAddModal = () => {
    setIsAddOpen(false);
  };

  return (
    <div
      className={`pudding-hydrate-gate flex min-h-screen w-full bg-background transition-opacity duration-150 ${
        isHydrated ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      {/* 左侧导航栏（桌面端固定可收起，移动端抽屉） */}
      <Sidebar
        key={isHydrated ? "ready" : "init"}
        categories={categories}
        selectedFilter={selectedFilter}
        onSelectFilter={setSelectedFilter}
        counts={counts}
        desktopCollapsed={preferences.sidebarCollapsed}
        onToggleDesktopCollapse={toggleSidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenManageCategories={() => setIsManageCategoriesOpen(true)}
      />

      {/* 右侧主内容区 */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 桌面端展开侧边栏悬浮按钮 */}
        <Tooltip open={preferences.sidebarCollapsed ? undefined : false}>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label={t.actions.expandSidebar}
              aria-hidden={!preferences.sidebarCollapsed}
              tabIndex={preferences.sidebarCollapsed ? 0 : -1}
              className={`fixed top-4 left-4 z-30 hidden h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-surface text-slate-700 shadow-xs transition-all duration-200 hover:bg-surface-muted dark:text-slate-200 lg:inline-flex ${
                preferences.sidebarCollapsed
                  ? "pointer-events-auto scale-100 opacity-100"
                  : "pointer-events-none scale-95 opacity-0"
              }`}
            >
              <PanelLeftOpen className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {t.actions.expandSidebar}
          </TooltipContent>
        </Tooltip>

        {/* 移动端左上角悬浮菜单按钮 */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label={t.actions.openMenu}
          className="fixed top-4 left-4 z-30 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-surface text-slate-700 shadow-xs transition hover:bg-surface-muted dark:text-slate-200 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <main className="@container mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-4 sm:px-8">
          {/* 顶部充分留白 + 两行克制时钟排版 + 搜索视觉重心 */}
          <section className="flex flex-col items-center gap-6 pt-16 pb-10 text-center sm:pt-24 sm:pb-14">
            <div className="flex min-h-[56px] flex-col items-center justify-center sm:min-h-[64px]">
              {clockDisplay ? (
                <>
                  <div className="font-mono text-3xl font-semibold tracking-tight text-foreground tabular-nums sm:text-4xl">
                    {clockDisplay.time}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                    <span>{clockDisplay.dateLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{clockDisplay.greeting}</span>
                  </div>
                </>
              ) : (
                <>
                  <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                    {t.app.name}
                  </h1>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                    {t.app.tagline}
                  </p>
                </>
              )}
            </div>

            <SearchBar
              query={query}
              onQueryChange={setQuery}
              engine={preferences.defaultSearchEngine}
              onEngineChange={setDefaultSearchEngine}
              openInNewTab={preferences.openInNewTab}
              localMatchCount={
                isLocalSearch
                  ? selectedFilter === "hidden"
                    ? filteredHiddenItems.length
                    : filteredItems.length
                  : undefined
              }
              onLocalSubmit={handleLocalSubmit}
            />
          </section>

          {/* 书签展示区（切换分类/筛选/模式时触发柔和进场动画） */}
          <section key={viewKey} className="flex-1 pb-12 animate-ui-view-in">
            {selectedFilter === "hidden" ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 sm:items-center">
                  <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2.5">
                    <div className="flex items-center gap-2">
                      <EyeOff className="h-4 w-4 shrink-0 text-accent-text" />
                      <h2 className="text-sm font-bold tracking-wide text-foreground sm:text-base">
                        {t.filters.hiddenSection}
                      </h2>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {t.filters.hiddenDesc}
                    </span>
                  </div>
                  {renderViewModeToggle("hidden", hiddenViewMode)}
                </div>

                {filteredHiddenItems.length > 0 ? (
                  <div
                    key={`hidden-${hiddenViewMode}`}
                    className={`${getBookmarkGridClass(hiddenViewMode)} animate-ui-view-in`}
                  >
                    {filteredHiddenItems.map((item) => (
                      <BookmarkCard
                        key={item.id}
                        item={item}
                        openInNewTab={preferences.openInNewTab}
                        viewMode={hiddenViewMode}
                        mode="hidden"
                        onRestore={restoreItem}
                        onPermanentDelete={(id) => {
                          const target =
                            hiddenItems.find((entry) => entry.id === id) ??
                            null;
                          setPendingPermanentDeleteItem(target);
                        }}
                      />
                    ))}
                  </div>
                ) : isActivelyLocalSearching ? (
                  emptyState
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-2xl bg-surface px-6 py-14 text-center">
                    <EyeOff className="h-10 w-10 text-accent-text/75" />
                    <h3 className="mt-3 text-sm font-semibold text-foreground sm:text-base">
                      {t.filters.hiddenEmptyTitle}
                    </h3>
                    <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                      {t.filters.hiddenEmptyDesc}
                    </p>
                  </div>
                )}
              </div>
            ) : showGroupedByCategory ? (
              <div className="space-y-9">
                {/* 置顶常用区 */}
                {pinnedItems.length > 0 && (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Pin className="h-4 w-4 text-accent-text" />
                        <h2 className="text-sm font-bold tracking-wide text-foreground sm:text-base">
                          {t.filters.pinnedSection}
                        </h2>
                      </div>
                      {renderViewModeToggle("pinned", pinnedViewMode)}
                    </div>
                    <div
                      key={`pinned-${pinnedViewMode}`}
                      className={`${getBookmarkGridClass(pinnedViewMode)} animate-ui-view-in`}
                    >
                      {pinnedItems.map((item) => (
                        <BookmarkCard
                          key={`pinned-${item.id}`}
                          item={item}
                          openInNewTab={preferences.openInNewTab}
                          viewMode={pinnedViewMode}
                          onTogglePin={togglePin}
                          onEdit={handleEditItem}
                          onHide={hideItem}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* 按一级分类分组展示 + Go Nav 风格二级子分类色块标签 */}
                {categoryTree.roots.map((root) => {
                  const children =
                    categoryTree.childrenByParent.get(root.id) ?? [];
                  const subtreeIds = new Set([
                    root.id,
                    ...children.map((c) => c.id),
                  ]);
                  const allGroupItems = items.filter((item) =>
                    subtreeIds.has(item.categoryId)
                  );
                  if (allGroupItems.length === 0) return null;

                  const rawSubId = groupSubFilters[root.id] ?? "all";
                  const activeSubId =
                    rawSubId !== "all" &&
                    children.some((c) => c.id === rawSubId)
                      ? rawSubId
                      : "all";
                  const displayItems =
                    activeSubId === "all"
                      ? allGroupItems
                      : allGroupItems.filter(
                          (item) => item.categoryId === activeSubId
                        );
                  const groupMode = getSectionViewMode(root.id);

                  return (
                    <div key={root.id} className="space-y-3.5">
                      {renderRootCategoryHeader(
                        root,
                        children,
                        activeSubId,
                        groupMode
                      )}

                      <div
                        key={`${root.id}-${activeSubId}-${groupMode}`}
                        className={`${getBookmarkGridClass(groupMode)} animate-ui-view-in`}
                      >
                        {displayItems.map((item) => (
                          <BookmarkCard
                            key={item.id}
                            item={item}
                            openInNewTab={preferences.openInNewTab}
                            viewMode={groupMode}
                            onTogglePin={togglePin}
                            onEdit={handleEditItem}
                            onHide={hideItem}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : !isActivelyLocalSearching && selectedFilter === "pinned" ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Pin className="h-4 w-4 text-accent-text" />
                    <h2 className="text-sm font-bold tracking-wide text-foreground sm:text-base">
                      {t.filters.pinnedSection}
                    </h2>
                  </div>
                  {renderViewModeToggle("pinned", pinnedViewMode)}
                </div>

                {filteredItems.length > 0 ? (
                  <div
                    key={`pinned-only-${pinnedViewMode}`}
                    className={`${getBookmarkGridClass(pinnedViewMode)} animate-ui-view-in`}
                  >
                    {filteredItems.map((item) => (
                      <BookmarkCard
                        key={item.id}
                        item={item}
                        openInNewTab={preferences.openInNewTab}
                        viewMode={pinnedViewMode}
                        onTogglePin={togglePin}
                        onEdit={handleEditItem}
                        onHide={hideItem}
                      />
                    ))}
                  </div>
                ) : (
                  emptyState
                )}
              </div>
            ) : !isActivelyLocalSearching && selectedCategory ? (
              (() => {
                const selectedSectionKey = selectedParent
                  ? selectedParent.id
                  : selectedCategory.id;
                const selectedSectionMode =
                  getSectionViewMode(selectedSectionKey);

                return (
                  <div className="space-y-4">
                    {/* 选中一级/二级分类时的标题、面包屑与原地子分类色块切换栏 */}
                    {selectedParent ? (
                      (() => {
                        const parentDesc = localize(selectedParent.description);
                        const currentDesc = localize(
                          selectedCategory.description
                        );
                        const parentButton = (
                          <button
                            type="button"
                            onClick={() => setSelectedFilter(selectedParent.id)}
                            className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-500 transition hover:text-accent-text dark:text-slate-400"
                          >
                            <CategoryIcon
                              name={selectedParent.icon}
                              className="h-4 w-4 text-accent-text"
                            />
                            <span>{localize(selectedParent.name)}</span>
                          </button>
                        );
                        const currentHeading = (
                          <h2 className="font-bold tracking-wide text-foreground">
                            {localize(selectedCategory.name)}
                          </h2>
                        );

                        return (
                          <div className="flex items-start justify-between gap-3 sm:items-center">
                            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm sm:text-base">
                              {parentDesc ? (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    {parentButton}
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="top"
                                    align="start"
                                    className="max-w-[280px] whitespace-normal break-words"
                                  >
                                    {parentDesc}
                                  </TooltipContent>
                                </Tooltip>
                              ) : (
                                parentButton
                              )}
                              <ChevronRight className="h-4 w-4 text-slate-400" />
                              {currentDesc ? (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    {currentHeading}
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="top"
                                    align="start"
                                    className="max-w-[260px] whitespace-normal break-words"
                                  >
                                    {currentDesc}
                                  </TooltipContent>
                                </Tooltip>
                              ) : (
                                currentHeading
                              )}
                            </div>
                            {renderViewModeToggle(
                              selectedParent.id,
                              selectedSectionMode
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      renderRootCategoryHeader(
                        selectedCategory,
                        selectedCategoryChildren,
                        activeRootSubId,
                        selectedSectionMode
                      )
                    )}

                    {displayedCategoryItems.length > 0 ? (
                      <div
                        key={
                          isRootCategoryView
                            ? `${selectedCategory.id}-${activeRootSubId}-${selectedSectionMode}`
                            : `${selectedCategory.id}-${selectedSectionMode}`
                        }
                        className={`${getBookmarkGridClass(selectedSectionMode)} animate-ui-view-in`}
                      >
                        {displayedCategoryItems.map((item) => (
                          <BookmarkCard
                            key={item.id}
                            item={item}
                            openInNewTab={preferences.openInNewTab}
                            viewMode={selectedSectionMode}
                            onTogglePin={togglePin}
                            onEdit={handleEditItem}
                            onHide={hideItem}
                          />
                        ))}
                      </div>
                    ) : (
                      emptyState
                    )}
                  </div>
                );
              })()
            ) : filteredItems.length > 0 ? (
              <div className={getBookmarkGridClass(preferences.viewMode)}>
                {filteredItems.map((item) => (
                  <BookmarkCard
                    key={item.id}
                    item={item}
                    openInNewTab={preferences.openInNewTab}
                    viewMode={preferences.viewMode}
                    onTogglePin={togglePin}
                    onEdit={handleEditItem}
                    onHide={hideItem}
                  />
                ))}
              </div>
            ) : (
              emptyState
            )}
          </section>
        </main>

        <footer className="py-6 pb-20 text-center text-xs text-slate-400 dark:text-slate-500 lg:pb-6">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
            {t.app.footerNote}
          </div>
        </footer>
      </div>

      {/* 右下角 Go Nav 风格悬浮操作栏 */}
      <FloatingActionDock
        accentTheme={preferences.accentTheme}
        onAccentChange={setAccentTheme}
        viewMode={preferences.viewMode}
        onViewModeChange={setViewMode}
        onOpenAddModal={handleOpenAddModal}
        onOpenManageCategories={() => setIsManageCategoriesOpen(true)}
        onOpenMigrationModal={() => setIsMigrationOpen(true)}
      />

      <AddBookmarkModal
        open={isAddOpen}
        categories={categories}
        editingItem={editingItem}
        onClose={handleCloseAddModal}
        onSubmit={addItem}
        onUpdate={updateItem}
        onCreateCategory={addCategory}
      />

      <ManageCategoriesModal
        open={isManageCategoriesOpen}
        categories={categories}
        itemCountsByCategory={counts.byCategory}
        onClose={() => setIsManageCategoriesOpen(false)}
        onAddCategory={addCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      <DataMigrationModal
        open={isMigrationOpen}
        onClose={() => setIsMigrationOpen(false)}
        onExportJson={exportJson}
        onImportJson={importJson}
        onResetLocal={resetLocalData}
      />

      {/* 「已隐藏」区彻底删除二次确认弹窗 */}
      <AlertDialog
        open={Boolean(pendingPermanentDeleteItem)}
        onOpenChange={(open) => {
          if (!open) setPendingPermanentDeleteItem(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t.filters.permanentDeleteTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t.filters.permanentDeleteConfirm.replace(
                "{title}",
                localize(pendingPermanentDeleteItem?.title)
              )}
              {pendingPermanentDeleteItem?.visibility === "public"
                ? t.filters.permanentDeletePublicNote
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.actions.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmPermanentDelete}>
              {t.actions.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
