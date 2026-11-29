"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_PREFERENCES,
  type AccentTheme,
  type CreateNavCategoryInput,
  type CreateNavItemInput,
  type NavCategory,
  type NavDataset,
  type NavItem,
  type SearchEngineId,
  type UpdateNavCategoryInput,
  type UpdateNavItemInput,
  type UserPreferences,
  type ViewMode,
} from "@/lib/data/schema";
import { StaticHybridNavRepository } from "@/lib/data/repository";
import { serializeDataset } from "@/lib/data/migration";

/**
 * 导航数据自定义 Hook（如果你熟悉 Vue，可以把它类比为 Pinia Store / Composable）。
 * 所有数据读写都经过 NavRepository 接口，未来切换到数据库 API 时无需修改此 Hook 外的组件。
 */
export function useNavStore(initialSeed: NavDataset) {
  const repository = useMemo(
    () => new StaticHybridNavRepository(initialSeed),
    [initialSeed]
  );

  // 初始直接使用静态 seed，保证首屏渲染即刻可见（无白屏闪烁）
  const [dataset, setDataset] = useState<NavDataset>(() => ({
    ...initialSeed,
    preferences: initialSeed.preferences ?? DEFAULT_PREFERENCES,
  }));
  const [hiddenItems, setHiddenItems] = useState<NavItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  const refresh = useCallback(async () => {
    const [nextDataset, nextHidden] = await Promise.all([
      repository.getDataset(),
      repository.getHiddenItems(),
    ]);
    setDataset(nextDataset);
    setHiddenItems(nextHidden);
    setIsHydrated(true);
  }, [repository]);

  useEffect(() => {
    let active = true;
    Promise.all([repository.getDataset(), repository.getHiddenItems()]).then(
      ([nextDataset, nextHidden]) => {
        if (!active) return;
        setDataset(nextDataset);
        setHiddenItems(nextHidden);
        setIsHydrated(true);
      }
    );
    return () => {
      active = false;
    };
  }, [repository]);

  const addCategory = useCallback(
    async (input: CreateNavCategoryInput): Promise<NavCategory> => {
      const created = await repository.addCategory(input);
      await refresh();
      return created;
    },
    [repository, refresh]
  );

  const updateCategory = useCallback(
    async (
      id: string,
      input: UpdateNavCategoryInput
    ): Promise<NavCategory | null> => {
      const updated = await repository.updateCategory(id, input);
      await refresh();
      return updated;
    },
    [repository, refresh]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      await repository.deleteCategory(id);
      await refresh();
    },
    [repository, refresh]
  );

  const reorderCategories = useCallback(
    async (orderedIds: string[]) => {
      await repository.reorderCategories(orderedIds);
      await refresh();
    },
    [repository, refresh]
  );

  const addItem = useCallback(
    async (input: CreateNavItemInput) => {
      await repository.addItem(input);
      await refresh();
    },
    [repository, refresh]
  );

  const updateItem = useCallback(
    async (id: string, input: UpdateNavItemInput): Promise<NavItem | null> => {
      const updated = await repository.updateItem(id, input);
      await refresh();
      return updated;
    },
    [repository, refresh]
  );

  const reorderItems = useCallback(
    async (
      updates: Array<{ id: string; sortOrder: number; categoryId?: string }>
    ) => {
      await repository.reorderItems(updates);
      await refresh();
    },
    [repository, refresh]
  );

  const reorderPinnedItems = useCallback(
    async (orderedIds: string[]) => {
      await repository.updatePreferences({ pinnedOrder: orderedIds });
      await refresh();
    },
    [repository, refresh]
  );

  const hideItem = useCallback(
    async (id: string) => {
      await repository.hideItem(id);
      await refresh();
    },
    [repository, refresh]
  );

  const restoreItem = useCallback(
    async (id: string) => {
      await repository.restoreItem(id);
      await refresh();
    },
    [repository, refresh]
  );

  const permanentlyDeleteItem = useCallback(
    async (id: string) => {
      await repository.permanentlyDeleteItem(id);
      await refresh();
    },
    [repository, refresh]
  );

  const togglePin = useCallback(
    async (id: string) => {
      await repository.togglePin(id);
      await refresh();
    },
    [repository, refresh]
  );

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      await repository.updatePreferences(patch);
      await refresh();
    },
    [repository, refresh]
  );

  const setDefaultSearchEngine = useCallback(
    async (engine: SearchEngineId) => {
      await updatePreferences({ defaultSearchEngine: engine });
    },
    [updatePreferences]
  );

  const setAccentTheme = useCallback(
    async (accentTheme: AccentTheme) => {
      await updatePreferences({ accentTheme });
    },
    [updatePreferences]
  );

  const setSidebarCollapsed = useCallback(
    async (collapsed: boolean) => {
      await updatePreferences({ sidebarCollapsed: collapsed });
    },
    [updatePreferences]
  );

  const setViewMode = useCallback(
    async (viewMode: ViewMode) => {
      const current = dataset.preferences?.sectionViewModes ?? {};
      await updatePreferences({
        viewMode,
        sectionViewModes: {
          ...current,
          pinned: viewMode,
        },
      });
    },
    [dataset.preferences?.sectionViewModes, updatePreferences]
  );

  const setSectionViewMode = useCallback(
    async (sectionKey: string, mode: ViewMode) => {
      const current = dataset.preferences?.sectionViewModes ?? {};
      await updatePreferences({
        sectionViewModes: {
          ...current,
          [sectionKey]: mode,
        },
      });
    },
    [dataset.preferences?.sectionViewModes, updatePreferences]
  );

  const toggleSidebarCollapsed = useCallback(async () => {
    const current = dataset.preferences?.sidebarCollapsed ?? false;
    await updatePreferences({ sidebarCollapsed: !current });
  }, [dataset.preferences?.sidebarCollapsed, updatePreferences]);

  const exportJson = useCallback(async () => {
    const fullDataset = await repository.getExportDataset();
    return serializeDataset(fullDataset);
  }, [repository]);

  const importJson = useCallback(
    async (rawJson: unknown) => {
      const stats = await repository.importDataset(rawJson);
      await refresh();
      return stats;
    },
    [repository, refresh]
  );

  const resetLocalData = useCallback(async () => {
    await repository.resetLocalOverlay();
    await refresh();
  }, [repository, refresh]);

  return {
    dataset,
    categories: dataset.categories,
    items: dataset.items,
    hiddenItems,
    preferences: dataset.preferences ?? DEFAULT_PREFERENCES,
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
    updatePreferences,
    setDefaultSearchEngine,
    setAccentTheme,
    setSidebarCollapsed,
    setViewMode,
    setSectionViewMode,
    toggleSidebarCollapsed,
    exportJson,
    importJson,
    resetLocalData,
  };
}
