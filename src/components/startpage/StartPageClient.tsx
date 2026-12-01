"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
} from "react";
import {
  ArrowUpDown,
  Check,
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
import { useFlipLayout } from "@/hooks/useFlipLayout";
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

type CardDragZone = "pinned" | "hidden" | "regular";

type SubcategoryDisplayMode = "all" | "grouped";

interface CardDragTarget {
  itemId: string;
  zone: CardDragZone;
}

// 分钟级外部订阅时钟，既避免 hydration mismatch 又符合 React 19 最佳实践
let currentMinuteTimestamp = Date.now();
const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;

/**
 * 订阅全局分钟级时钟心跳，供 `useSyncExternalStore` 驱动顶部时间与问候语更新。
 */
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

/**
 * 返回客户端当前分钟时间戳快照，用于计算实时时间显示。
 */
function getClientClockSnapshot(): number | null {
  return currentMinuteTimestamp;
}

/**
 * 服务端预渲染阶段返回 `null`，避免服务器与客户端时钟差异引发 hydration 报错。
 */
function getServerClockSnapshot(): number | null {
  return null;
}

const BOOKMARK_CARD_GRID_CLASS =
  "grid grid-cols-1 gap-3.5 sm:gap-4 @sm:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4 @6xl:grid-cols-5";

const BOOKMARK_ICON_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-x-1.5 gap-y-2 sm:grid-cols-[repeat(auto-fill,minmax(76px,1fr))] sm:gap-x-1.5 sm:gap-y-2.5";

/**
 * 提取多语言文本中所有已填写的语种内容并拼接，用于站内跨语言关键词搜索。
 */
function extractAllLocalizedValues(text: LocalizedText | undefined): string {
  if (!text) return "";
  if (typeof text === "string") return text;
  return [text["zh-CN"], text.en, text.ja].filter(Boolean).join(" ");
}

/**
 * 判断书签的名称、简介、网址与标签是否同时包含全部搜索分词（AND 匹配）。
 */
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

/**
 * 起始页交互工作台主客户端组件：统筹侧边栏筛选、搜索栏、分栏/视图切换、卡片拖拽排序与各类管理弹窗。
 */
export function StartPageClient({ initialSeed }: StartPageClientProps) {
  const { locale, t, localize } = useI18n();
  const {
    categories,
    items,
    hiddenItems,
    preferences,
    isHydrated,
    addCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    addItem,
    updateItem,
    reorderItems,
    reorderPinnedItems,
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
  const [groupDisplayModes, setGroupDisplayModes] = useState<
    Record<string, SubcategoryDisplayMode>
  >({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NavItem | null>(null);
  const [isManageCategoriesOpen, setIsManageCategoriesOpen] = useState(false);
  const [isMigrationOpen, setIsMigrationOpen] = useState(false);
  const [pendingPermanentDeleteItem, setPendingPermanentDeleteItem] =
    useState<NavItem | null>(null);
  const [cardSortMode, setCardSortMode] = useState(false);
  const [previewItems, setPreviewItems] = useState<NavItem[] | null>(null);
  const [previewHiddenItems, setPreviewHiddenItems] = useState<
    NavItem[] | null
  >(null);
  const [previewPinnedOrder, setPreviewPinnedOrder] = useState<string[] | null>(
    null
  );
  const [dragCard, setDragCard] = useState<CardDragTarget | null>(null);
  const [dragOverGroupId, setDragOverGroupId] = useState<string | null>(null);
  const lastCardSwapRef = useRef<{ key: string; at: number } | null>(null);
  const pendingCardUpdatesRef = useRef<Array<{
    id: string;
    sortOrder: number;
    categoryId?: string;
  }> | null>(null);
  const pendingPinnedOrderRef = useRef<string[] | null>(null);
  const dragCancelledRef = useRef(false);

  const effectiveItems = previewItems ?? items;
  const effectiveHiddenItems = previewHiddenItems ?? hiddenItems;
  const effectivePinnedOrder = useMemo(
    () => previewPinnedOrder ?? preferences.pinnedOrder ?? [],
    [previewPinnedOrder, preferences.pinnedOrder]
  );

  const cardsLayoutKey = useMemo(
    () =>
      [
        ...effectiveItems.map((i) => `${i.id}:${i.categoryId}:${i.sortOrder}`),
        ...effectiveHiddenItems.map((i) => `h:${i.id}:${i.sortOrder}`),
        `p:${effectivePinnedOrder.join(",")}`,
      ].join("|"),
    [effectiveItems, effectiveHiddenItems, effectivePinnedOrder]
  );

  const { registerElement: registerCardElement, capture: captureCardLayout } =
    useFlipLayout(cardsLayoutKey, { duration: 220 });

  useEffect(() => {
    if (!dragCard) return;
    /**
     * 卡片拖拽过程中按下 Esc 键时取消本次拖拽，还原拖动前的原始顺序。
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dragCancelledRef.current = true;
        setPreviewItems(null);
        setPreviewHiddenItems(null);
        setPreviewPinnedOrder(null);
        setDragCard(null);
        setDragOverGroupId(null);
        pendingCardUpdatesRef.current = null;
        pendingPinnedOrderRef.current = null;
        lastCardSwapRef.current = null;
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [dragCard]);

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

    const matched = effectiveItems.filter((item) => {
      if (selectedFilter === "pinned" && !item.pinned) return false;
      if (selectedFilter === "private" && item.visibility !== "private")
        return false;
      if (selectedSubtreeIds && !selectedSubtreeIds.has(item.categoryId)) {
        return false;
      }
      return matchesSearchTokens(item, searchTokens);
    });

    if (selectedFilter === "pinned") {
      const orderMap = new Map(
        effectivePinnedOrder.map((id, idx) => [id, idx])
      );
      return [...matched].sort((a, b) => {
        const idxA = orderMap.get(a.id);
        const idxB = orderMap.get(b.id);
        if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
        if (idxA !== undefined) return -1;
        if (idxB !== undefined) return 1;
        return a.sortOrder - b.sortOrder;
      });
    }

    return matched;
  }, [
    effectiveItems,
    effectivePinnedOrder,
    selectedFilter,
    selectedSubtreeIds,
    searchTokens,
  ]);

  const filteredHiddenItems = useMemo(() => {
    if (selectedFilter !== "hidden") return [];
    return effectiveHiddenItems.filter((item) =>
      matchesSearchTokens(item, searchTokens)
    );
  }, [effectiveHiddenItems, selectedFilter, searchTokens]);

  const showGroupedByCategory =
    selectedFilter === "all" && !isActivelyLocalSearching;

  /**
   * 在「站内」搜索模式下按回车提交时，直接打开当前匹配列表中的首个书签网址。
   */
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

  const pinnedItems = useMemo(() => {
    const pinned = effectiveItems.filter((item) => item.pinned);
    const orderMap = new Map(effectivePinnedOrder.map((id, idx) => [id, idx]));
    return pinned.sort((a, b) => {
      const idxA = orderMap.get(a.id);
      const idxB = orderMap.get(b.id);
      if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
      if (idxA !== undefined) return -1;
      if (idxB !== undefined) return 1;
      return a.sortOrder - b.sortOrder;
    });
  }, [effectiveItems, effectivePinnedOrder]);

  const selectedCategory = categoryTree.categoryById.get(selectedFilter);
  const selectedParent = selectedCategory?.parentId
    ? categoryTree.categoryById.get(selectedCategory.parentId)
    : undefined;
  const selectedCategoryChildren = selectedCategory
    ? categoryTree.childrenByParent.get(selectedCategory.id) ?? []
    : [];

  /**
   * 解析指定区块的视图模式（优先取区块独立配置；置顶区默认图标模式，其余沿用全局模式）。
   */
  const getSectionViewMode = (sectionKey: string): ViewMode => {
    const explicit = preferences.sectionViewModes?.[sectionKey];
    if (explicit) return explicit;
    if (sectionKey === "pinned") return "icon";
    return preferences.viewMode;
  };

  /**
   * 根据视图模式返回书签列表的响应式 Grid 布局类名（卡片多列或紧凑图标网格）。
   */
  const getBookmarkGridClass = (mode: ViewMode): string =>
    mode === "icon" ? BOOKMARK_ICON_GRID_CLASS : BOOKMARK_CARD_GRID_CLASS;

  const pinnedViewMode = getSectionViewMode("pinned");
  const hiddenViewMode = getSectionViewMode("hidden");

  const viewKey = `${selectedFilter}:${isActivelyLocalSearching ? "searching" : "browse"}`;
  const isCardSorting = cardSortMode && !isActivelyLocalSearching;

  /**
   * 重置卡片拖拽期间的临时预览数组、目标分组高亮与节流缓存。
   */
  const resetCardDragState = () => {
    setDragCard(null);
    setDragOverGroupId(null);
    setPreviewItems(null);
    setPreviewHiddenItems(null);
    setPreviewPinnedOrder(null);
    lastCardSwapRef.current = null;
    pendingCardUpdatesRef.current = null;
    pendingPinnedOrderRef.current = null;
    dragCancelledRef.current = false;
  };

  /**
   * 结束拖拽时若未按 `Esc` 取消，则按拖拽区（置顶区 / 普通或隐藏区）提交最新排序结果。
   */
  const commitCardDrag = () => {
    const pinnedOrder = pendingPinnedOrderRef.current;
    const updates = pendingCardUpdatesRef.current;
    const wasCancelled = dragCancelledRef.current;
    resetCardDragState();
    if (wasCancelled) return;
    if (pinnedOrder && pinnedOrder.length > 0) {
      void reorderPinnedItems(pinnedOrder);
    } else if (updates && updates.length > 0) {
      void reorderItems(updates);
    }
  };

  /**
   * 切换卡片拖拽排序模式，并清理残留的拖拽状态。
   */
  const handleToggleCardSortMode = () => {
    setCardSortMode((prev) => !prev);
    resetCardDragState();
  };

  /**
   * 将拖拽过程中的临时 `sortOrder` 与跨分类移动即时应用到前端预览状态（触发 FLIP 位移动画）。
   */
  const applyLiveCardUpdates = (
    targetZone: CardDragZone,
    updates: Array<{ id: string; sortOrder: number; categoryId?: string }>
  ) => {
    const updateMap = new Map(updates.map((u) => [u.id, u]));
    pendingCardUpdatesRef.current = updates;

    if (targetZone === "hidden") {
      setPreviewHiddenItems((prev) =>
        (prev ?? hiddenItems)
          .map((entry) => {
            const patch = updateMap.get(entry.id);
            return patch ? { ...entry, sortOrder: patch.sortOrder } : entry;
          })
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
      return;
    }

    setPreviewItems((prev) =>
      (prev ?? items)
        .map((entry) => {
          const patch = updateMap.get(entry.id);
          if (!patch) return entry;
          return {
            ...entry,
            sortOrder: patch.sortOrder,
            categoryId: patch.categoryId ?? entry.categoryId,
          };
        })
        .sort((a, b) => a.sortOrder - b.sortOrder)
    );
  };

  /**
   * 拖拽卡片悬停到同区另一卡片上方时计算新索引（置顶区更新 `pinnedOrder`，常规区可跨分类挪位并捕获 FLIP 坐标）。
   */
  const handleLiveHoverCard = (
    event: DragEvent<HTMLDivElement>,
    targetZone: CardDragZone,
    targetItem: NavItem,
    targetList: NavItem[],
    groupRootId?: string
  ) => {
    if (!isCardSorting || !dragCard || dragCard.zone !== targetZone) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    if (groupRootId && dragOverGroupId !== groupRootId) {
      setDragOverGroupId(groupRootId);
    }

    if (dragCard.itemId === targetItem.id) {
      return;
    }

    const swapKey = `${targetZone}:${targetItem.id}`;
    const now = event.timeStamp;
    if (lastCardSwapRef.current && now - lastCardSwapRef.current.at < 250) {
      return;
    }

    const sourcePool =
      targetZone === "hidden" ? effectiveHiddenItems : effectiveItems;
    const sourceItem = sourcePool.find((entry) => entry.id === dragCard.itemId);
    if (!sourceItem) return;

    const existingIndex = targetList.findIndex(
      (entry) => entry.id === sourceItem.id
    );
    const targetIndex = targetList.findIndex(
      (entry) => entry.id === targetItem.id
    );
    if (targetIndex === -1) return;

    const reordered = [...targetList];
    if (existingIndex !== -1) {
      const [moved] = reordered.splice(existingIndex, 1);
      reordered.splice(targetIndex, 0, moved);
    } else {
      reordered.splice(targetIndex, 0, sourceItem);
    }

    captureCardLayout();
    lastCardSwapRef.current = { key: swapKey, at: now };

    if (targetZone === "pinned") {
      const nextPinnedIds = reordered.map((entry) => entry.id);
      pendingPinnedOrderRef.current = nextPinnedIds;
      setPreviewPinnedOrder(nextPinnedIds);
      return;
    }

    const shouldUpdateCategory =
      targetZone === "regular" &&
      sourceItem.categoryId !== targetItem.categoryId;

    applyLiveCardUpdates(
      targetZone,
      reordered.map((entry, idx) => ({
        id: entry.id,
        sortOrder: (idx + 1) * 10,
        ...(shouldUpdateCategory && entry.id === sourceItem.id
          ? { categoryId: targetItem.categoryId }
          : {}),
      }))
    );
  };

  /**
   * 拖拽常规卡片悬停到另一个分类区块或空分类容器时，实时将其移入该分组末尾并高亮目标分组。
   */
  const handleLiveHoverRegularGroup = (
    event: DragEvent<HTMLDivElement>,
    rootId: string,
    targetCategoryId: string,
    groupItems: NavItem[]
  ) => {
    if (!isCardSorting || !dragCard || dragCard.zone !== "regular") {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    if (dragOverGroupId !== rootId) {
      setDragOverGroupId(rootId);
    }

    // 若拖拽卡片尚未进入该分组，悬停到空分组或分组空白处时直接实时移入末尾
    if (groupItems.some((entry) => entry.id === dragCard.itemId)) {
      return;
    }

    const swapKey = `group:${rootId}`;
    const now = event.timeStamp;
    if (
      lastCardSwapRef.current &&
      lastCardSwapRef.current.key === swapKey &&
      now - lastCardSwapRef.current.at < 180
    ) {
      return;
    }

    const sourceItem = effectiveItems.find(
      (entry) => entry.id === dragCard.itemId
    );
    if (!sourceItem) return;

    captureCardLayout();
    lastCardSwapRef.current = { key: swapKey, at: now };
    const reordered = [...groupItems, sourceItem];

    applyLiveCardUpdates(
      "regular",
      reordered.map((entry, idx) => ({
        id: entry.id,
        sortOrder: (idx + 1) * 10,
        ...(entry.id === sourceItem.id &&
        sourceItem.categoryId !== targetCategoryId
          ? { categoryId: targetCategoryId }
          : {}),
      }))
    );
  };

  /**
   * 允许同区容器空白区域接收 `dragover` 事件，避免光标在卡片间隙中闪烁为禁用符号。
   */
  const handleZoneContainerDragOver = (
    event: DragEvent<HTMLDivElement>,
    zone: CardDragZone
  ) => {
    if (!isCardSorting || !dragCard || dragCard.zone !== zone) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
  };

  /**
   * 在卡片或分组容器上释放鼠标时确认提交当前排序结果。
   */
  const handleDropCardOrGroup = (event: DragEvent<HTMLDivElement>) => {
    if (!isCardSorting || !dragCard) return;
    event.preventDefault();
    event.stopPropagation();
    commitCardDrag();
  };

  /**
   * 为单个 `BookmarkCard` 组装排序模式下的拖拽属性、引用注册回调与初始快照逻辑。
   */
  const getCardDragProps = (
    item: NavItem,
    zone: CardDragZone,
    targetList: NavItem[],
    groupRootId?: string
  ) => ({
    sortMode: isCardSorting,
    isDragging: dragCard?.itemId === item.id && dragCard?.zone === zone,
    dragRef: registerCardElement(`${zone}:${item.id}`),
    onDragStart: (event: DragEvent<HTMLDivElement>) => {
      if (!isCardSorting) return;
      event.stopPropagation();
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", item.id);
      dragCancelledRef.current = false;
      pendingCardUpdatesRef.current = null;
      pendingPinnedOrderRef.current = null;
      lastCardSwapRef.current = null;
      if (zone === "hidden") {
        setPreviewHiddenItems(hiddenItems);
      } else if (zone === "pinned") {
        setPreviewPinnedOrder(pinnedItems.map((entry) => entry.id));
      } else {
        setPreviewItems(items);
        if (groupRootId) setDragOverGroupId(groupRootId);
      }
      setDragCard({ itemId: item.id, zone });
    },
    onDragOver: (event: DragEvent<HTMLDivElement>) =>
      handleLiveHoverCard(event, zone, item, targetList, groupRootId),
    onDrop: handleDropCardOrGroup,
    onDragEnd: commitCardDrag,
  });

  /**
   * 渲染分区右上角的工具栏：卡片拖拽排序开关 + 卡片/图标视图切换按钮组。
   */
  const renderViewModeToggle = (sectionKey: string, currentMode: ViewMode) => {
    const options = [
      { mode: "card" as const, label: t.actions.viewCard, Icon: LayoutList },
      { mode: "icon" as const, label: t.actions.viewIcon, Icon: LayoutGrid },
    ];
    return (
      <div className="inline-flex shrink-0 items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleToggleCardSortMode}
              aria-label={
                cardSortMode ? t.actions.doneSorting : t.actions.sortCards
              }
              aria-pressed={cardSortMode}
              className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition ${
                cardSortMode
                  ? "bg-accent text-white hover:bg-accent-hover"
                  : "bg-surface text-slate-400 hover:bg-surface-muted hover:text-foreground dark:text-slate-500"
              }`}
            >
              {cardSortMode ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <ArrowUpDown className="h-3.5 w-3.5" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">
            {cardSortMode ? t.actions.doneSorting : t.actions.sortCards}
          </TooltipContent>
        </Tooltip>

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
      </div>
    );
  };

  /**
   * 生成一级分类「全部 / 分类展示」胶囊按钮样式类名。
   */
  const subPillClass = (active: boolean) =>
    `cursor-pointer rounded-lg px-2.5 py-1 text-xs transition ${
      active
        ? "bg-accent-soft font-semibold text-accent-text"
        : "bg-surface font-medium text-slate-600 hover:bg-surface-muted hover:text-foreground dark:text-slate-300"
    }`;

  /**
   * 在「全部」展示模式下，先按所属二级分类的排序、再按卡片自身的 `sortOrder` 排序展示书签。
   */
  const sortRootGroupItems = (
    groupItems: NavItem[],
    children: NavCategory[]
  ): NavItem[] => {
    const childOrderMap = new Map(children.map((child, idx) => [child.id, idx]));
    return [...groupItems].sort((a, b) => {
      const rankA = childOrderMap.get(a.categoryId) ?? -1;
      const rankB = childOrderMap.get(b.categoryId) ?? -1;
      if (rankA !== rankB) return rankA - rankB;
      return a.sortOrder - b.sortOrder;
    });
  };

  /**
   * 渲染一级分类下的「全部 / 分类展示」切换按钮组。
   */
  const renderSubcategoryModeButtons = (
    rootId: string,
    activeMode: SubcategoryDisplayMode
  ) => (
    <div
      role="group"
      className="flex flex-wrap items-center gap-1.5"
    >
      <button
        type="button"
        onClick={() =>
          setGroupDisplayModes((prev) => ({
            ...prev,
            [rootId]: "all",
          }))
        }
        aria-pressed={activeMode === "all"}
        className={subPillClass(activeMode === "all")}
      >
        {t.filters.all}
      </button>
      <button
        type="button"
        onClick={() =>
          setGroupDisplayModes((prev) => ({
            ...prev,
            [rootId]: "grouped",
          }))
        }
        aria-pressed={activeMode === "grouped"}
        className={subPillClass(activeMode === "grouped")}
      >
        {t.filters.groupedDisplay}
      </button>
    </div>
  );

  /**
   * 渲染一级分类区块头部：包含带 Tooltip 说明的分类标题、「全部/分类展示」切换与右侧视图控制条。
   */
  const renderRootCategoryHeader = (
    category: NavCategory,
    children: NavCategory[],
    activeDisplayMode: SubcategoryDisplayMode,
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
            {renderSubcategoryModeButtons(category.id, activeDisplayMode)}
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

  /**
   * 根据一级分类的「全部 / 分类展示」状态渲染对应书签列表，或按二级子分类分组并支持组间跨分类拖拽。
   */
  const renderRootCategorySectionContent = (
    root: NavCategory,
    children: NavCategory[],
    groupItems: NavItem[],
    activeDisplayMode: SubcategoryDisplayMode,
    sectionViewMode: ViewMode
  ) => {
    if (children.length > 0 && activeDisplayMode === "grouped") {
      const directItems = groupItems.filter(
        (item) => item.categoryId === root.id
      );
      return (
        <div
          key={`${root.id}-grouped-${sectionViewMode}`}
          className="space-y-5 animate-ui-view-in"
        >
          {directItems.length > 0 && (
            <div className={getBookmarkGridClass(sectionViewMode)}>
              {directItems.map((item) => (
                <BookmarkCard
                  key={item.id}
                  item={item}
                  openInNewTab={preferences.openInNewTab}
                  viewMode={sectionViewMode}
                  {...getCardDragProps(item, "regular", directItems, root.id)}
                  onTogglePin={togglePin}
                  onEdit={handleEditItem}
                  onHide={hideItem}
                />
              ))}
            </div>
          )}

          {children.map((child) => {
            const childItems = groupItems.filter(
              (item) => item.categoryId === child.id
            );
            const childDesc = localize(child.description);
            const childHeading = (
              <div className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                />
                <h3 className="text-xs font-semibold tracking-wide text-slate-600 dark:text-slate-300 sm:text-sm">
                  {localize(child.name)}
                </h3>
                <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                  {childItems.length}
                </span>
              </div>
            );
            const isChildDragOver =
              isCardSorting &&
              dragCard?.zone === "regular" &&
              dragOverGroupId === child.id;

            return (
              <div
                key={child.id}
                onDragOver={(e) =>
                  handleLiveHoverRegularGroup(
                    e,
                    child.id,
                    child.id,
                    childItems
                  )
                }
                onDragLeave={(e) => {
                  if (
                    !e.currentTarget.contains(e.relatedTarget as Node) &&
                    dragOverGroupId === child.id
                  ) {
                    setDragOverGroupId(null);
                  }
                }}
                onDrop={handleDropCardOrGroup}
                className={`-mx-2 space-y-2.5 rounded-xl px-2 py-1.5 transition-colors duration-200 ${
                  isChildDragOver ? "bg-accent-soft/45" : "bg-transparent"
                }`}
              >
                {childDesc ? (
                  <Tooltip>
                    <TooltipTrigger asChild>{childHeading}</TooltipTrigger>
                    <TooltipContent
                      side="top"
                      align="start"
                      className="max-w-[260px] whitespace-normal break-words"
                    >
                      {childDesc}
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  childHeading
                )}

                {childItems.length > 0 ? (
                  <div className={getBookmarkGridClass(sectionViewMode)}>
                    {childItems.map((item) => (
                      <BookmarkCard
                        key={item.id}
                        item={item}
                        openInNewTab={preferences.openInNewTab}
                        viewMode={sectionViewMode}
                        {...getCardDragProps(
                          item,
                          "regular",
                          childItems,
                          child.id
                        )}
                        onTogglePin={togglePin}
                        onEdit={handleEditItem}
                        onHide={hideItem}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-surface/70 px-4 py-3 text-center text-xs text-slate-400 dark:text-slate-500">
                    {isCardSorting
                      ? t.actions.dropHereToMove
                      : t.filters.subcategoryEmpty}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    const sortedItems = sortRootGroupItems(groupItems, children);
    if (sortedItems.length === 0) {
      return isCardSorting ? (
        <div className="rounded-xl bg-surface/70 px-4 py-6 text-center text-xs text-slate-400 dark:text-slate-500">
          {t.actions.dropHereToMove}
        </div>
      ) : (
        emptyState
      );
    }

    return (
      <div
        key={`${root.id}-${activeDisplayMode}-${sectionViewMode}`}
        className={`${getBookmarkGridClass(sectionViewMode)} animate-ui-view-in`}
      >
        {sortedItems.map((item) => (
          <BookmarkCard
            key={item.id}
            item={item}
            openInNewTab={preferences.openInNewTab}
            viewMode={sectionViewMode}
            {...getCardDragProps(item, "regular", sortedItems, root.id)}
            onTogglePin={togglePin}
            onEdit={handleEditItem}
            onHide={hideItem}
          />
        ))}
      </div>
    );
  };

  const isRootCategoryView =
    !isActivelyLocalSearching &&
    Boolean(
      selectedCategory && !selectedParent && selectedCategoryChildren.length > 0
    );

  const activeRootDisplayMode: SubcategoryDisplayMode =
    isRootCategoryView && selectedCategory
      ? groupDisplayModes[selectedCategory.id] ?? "all"
      : "all";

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

  /**
   * 二次确认后彻底删除「已隐藏」区中选中的书签。
   */
  const handleConfirmPermanentDelete = async () => {
    if (!pendingPermanentDeleteItem) return;
    await permanentlyDeleteItem(pendingPermanentDeleteItem.id);
    setPendingPermanentDeleteItem(null);
  };

  /**
   * 删除自定义分类并在侧边栏当前正选中该分类（或其子分类）时自动回退到「全部」视图。
   */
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

  /**
   * 打开新增私人书签弹窗。
   */
  const handleOpenAddModal = () => {
    setEditingItem(null);
    setIsAddOpen(true);
  };

  /**
   * 打开书签编辑弹窗并填入当前待编辑书签数据。
   */
  const handleEditItem = (item: NavItem) => {
    setEditingItem(item);
    setIsAddOpen(true);
  };

  /**
   * 关闭新增/编辑书签弹窗。
   */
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
        onReorderCategories={reorderCategories}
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
                  <h1 className="sr-only">
                    {t.app.name} — {t.app.tagline}
                  </h1>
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
            {isCardSorting && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-accent-text animate-ui-fade-in">
                <span className="flex items-center gap-2">
                  <ArrowUpDown className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.actions.cardSortHint}</span>
                </span>
                <button
                  type="button"
                  onClick={handleToggleCardSortMode}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-accent-hover"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{t.actions.doneSorting}</span>
                </button>
              </div>
            )}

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
                    onDragOver={(e) => handleZoneContainerDragOver(e, "hidden")}
                    onDrop={handleDropCardOrGroup}
                    className={`${getBookmarkGridClass(hiddenViewMode)} animate-ui-view-in`}
                  >
                    {filteredHiddenItems.map((item) => (
                      <BookmarkCard
                        key={item.id}
                        item={item}
                        openInNewTab={preferences.openInNewTab}
                        viewMode={hiddenViewMode}
                        mode="hidden"
                        {...getCardDragProps(item, "hidden", filteredHiddenItems)}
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
                {/* 置顶常用区（仅限置顶区内部排序） */}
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
                      onDragOver={(e) =>
                        handleZoneContainerDragOver(e, "pinned")
                      }
                      onDrop={handleDropCardOrGroup}
                      className={`${getBookmarkGridClass(pinnedViewMode)} animate-ui-view-in`}
                    >
                      {pinnedItems.map((item) => (
                        <BookmarkCard
                          key={`pinned-${item.id}`}
                          item={item}
                          openInNewTab={preferences.openInNewTab}
                          viewMode={pinnedViewMode}
                          {...getCardDragProps(item, "pinned", pinnedItems)}
                          onTogglePin={togglePin}
                          onEdit={handleEditItem}
                          onHide={hideItem}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* 按一级分类分组展示（支持「全部 / 分类展示」两种模式及实时拖拽排序） */}
                <div
                  onDragOver={(e) => handleZoneContainerDragOver(e, "regular")}
                  onDrop={handleDropCardOrGroup}
                  className="space-y-9"
                >
                {categoryTree.roots.map((root) => {
                  const children =
                    categoryTree.childrenByParent.get(root.id) ?? [];
                  const subtreeIds = new Set([
                    root.id,
                    ...children.map((c) => c.id),
                  ]);
                  const allGroupItems = effectiveItems.filter((item) =>
                    subtreeIds.has(item.categoryId)
                  );
                  if (allGroupItems.length === 0 && !isCardSorting) return null;

                  const activeDisplayMode =
                    groupDisplayModes[root.id] ?? "all";
                  const groupMode = getSectionViewMode(root.id);
                  const dropTargetCategoryId = children[0]?.id ?? root.id;
                  const sortedGroupItems = sortRootGroupItems(
                    allGroupItems,
                    children
                  );
                  const isGroupDragOver =
                    isCardSorting &&
                    dragCard?.zone === "regular" &&
                    dragOverGroupId === root.id;

                  return (
                    <div
                      key={root.id}
                      onDragOver={(e) =>
                        handleLiveHoverRegularGroup(
                          e,
                          root.id,
                          dropTargetCategoryId,
                          sortedGroupItems
                        )
                      }
                      onDragLeave={(e) => {
                        if (
                          !e.currentTarget.contains(e.relatedTarget as Node) &&
                          dragOverGroupId === root.id
                        ) {
                          setDragOverGroupId(null);
                        }
                      }}
                      onDrop={handleDropCardOrGroup}
                      className={`-mx-2.5 space-y-3.5 rounded-2xl px-2.5 py-2 transition-colors duration-200 ${
                        isGroupDragOver ? "bg-accent-soft/45" : "bg-transparent"
                      }`}
                    >
                      {renderRootCategoryHeader(
                        root,
                        children,
                        activeDisplayMode,
                        groupMode
                      )}

                      {sortedGroupItems.length > 0 ||
                      (children.length > 0 &&
                        activeDisplayMode === "grouped") ? (
                        renderRootCategorySectionContent(
                          root,
                          children,
                          allGroupItems,
                          activeDisplayMode,
                          groupMode
                        )
                      ) : (
                        <div className="rounded-xl bg-surface/70 px-4 py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                          {t.actions.dropHereToMove}
                        </div>
                      )}
                    </div>
                  );
                })}
                </div>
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
                    onDragOver={(e) => handleZoneContainerDragOver(e, "pinned")}
                    onDrop={handleDropCardOrGroup}
                    className={`${getBookmarkGridClass(pinnedViewMode)} animate-ui-view-in`}
                  >
                    {filteredItems.map((item) => (
                      <BookmarkCard
                        key={item.id}
                        item={item}
                        openInNewTab={preferences.openInNewTab}
                        viewMode={pinnedViewMode}
                        {...getCardDragProps(item, "pinned", filteredItems)}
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
                  <div
                    onDragOver={(e) =>
                      handleZoneContainerDragOver(e, "regular")
                    }
                    onDrop={handleDropCardOrGroup}
                    className="space-y-4"
                  >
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
                        activeRootDisplayMode,
                        selectedSectionMode
                      )
                    )}

                    {selectedParent ? (
                      filteredItems.length > 0 ? (
                        <div
                          key={`${selectedCategory.id}-${selectedSectionMode}`}
                          onDragOver={(e) =>
                            handleZoneContainerDragOver(e, "regular")
                          }
                          onDrop={handleDropCardOrGroup}
                          className={`${getBookmarkGridClass(selectedSectionMode)} animate-ui-view-in`}
                        >
                          {filteredItems.map((item) => (
                            <BookmarkCard
                              key={item.id}
                              item={item}
                              openInNewTab={preferences.openInNewTab}
                              viewMode={selectedSectionMode}
                              {...getCardDragProps(
                                item,
                                "regular",
                                filteredItems
                              )}
                              onTogglePin={togglePin}
                              onEdit={handleEditItem}
                              onHide={hideItem}
                            />
                          ))}
                        </div>
                      ) : (
                        emptyState
                      )
                    ) : (
                      renderRootCategorySectionContent(
                        selectedCategory,
                        selectedCategoryChildren,
                        filteredItems,
                        activeRootDisplayMode,
                        selectedSectionMode
                      )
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
        onUpdateCategory={updateCategory}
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
