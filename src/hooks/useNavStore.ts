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

  /**
   * 从数据仓库重新拉取合并后的可见数据集与隐藏书签，并同步更新本地 React 状态。
   */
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

  /**
   * 创建自定义分类并刷新全局导航状态。
   */
  const addCategory = useCallback(
    async (input: CreateNavCategoryInput): Promise<NavCategory> => {
      const created = await repository.addCategory(input);
      await refresh();
      return created;
    },
    [repository, refresh]
  );

  /**
   * 更新分类名称、简介、图标或父级归属并刷新状态。
   */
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

  /**
   * 删除自定义分类并将旗下书签安全迁移后刷新状态。
   */
  const deleteCategory = useCallback(
    async (id: string) => {
      await repository.deleteCategory(id);
      await refresh();
    },
    [repository, refresh]
  );

  /**
   * 持久化侧边栏拖拽后的同级分类顺序并刷新状态。
   */
  const reorderCategories = useCallback(
    async (orderedIds: string[]) => {
      await repository.reorderCategories(orderedIds);
      await refresh();
    },
    [repository, refresh]
  );

  /**
   * 添加私人书签并刷新状态。
   */
  const addItem = useCallback(
    async (input: CreateNavItemInput) => {
      await repository.addItem(input);
      await refresh();
    },
    [repository, refresh]
  );

  /**
   * 更新指定书签信息（公开或私人）并刷新状态。
   */
  const updateItem = useCallback(
    async (id: string, input: UpdateNavItemInput): Promise<NavItem | null> => {
      const updated = await repository.updateItem(id, input);
      await refresh();
      return updated;
    },
    [repository, refresh]
  );

  /**
   * 批量提交拖拽重排后的普通书签顺序与跨分类移动结果。
   */
  const reorderItems = useCallback(
    async (
      updates: Array<{ id: string; sortOrder: number; categoryId?: string }>
    ) => {
      await repository.reorderItems(updates);
      await refresh();
    },
    [repository, refresh]
  );

  /**
   * 单独保存置顶区拖拽排序后的 ID 序列（存入 `preferences.pinnedOrder`）。
   */
  const reorderPinnedItems = useCallback(
    async (orderedIds: string[]) => {
      await repository.updatePreferences({ pinnedOrder: orderedIds });
      await refresh();
    },
    [repository, refresh]
  );

  /**
   * 隐藏指定书签并刷新状态。
   */
  const hideItem = useCallback(
    async (id: string) => {
      await repository.hideItem(id);
      await refresh();
    },
    [repository, refresh]
  );

  /**
   * 将隐藏区中的书签恢复至主导航并刷新状态。
   */
  const restoreItem = useCallback(
    async (id: string) => {
      await repository.restoreItem(id);
      await refresh();
    },
    [repository, refresh]
  );

  /**
   * 彻底删除书签（私人移除 / 公开永久屏蔽）并刷新状态。
   */
  const permanentlyDeleteItem = useCallback(
    async (id: string) => {
      await repository.permanentlyDeleteItem(id);
      await refresh();
    },
    [repository, refresh]
  );

  /**
   * 切换书签置顶状态并刷新状态。
   */
  const togglePin = useCallback(
    async (id: string) => {
      await repository.togglePin(id);
      await refresh();
    },
    [repository, refresh]
  );

  /**
   * 局部更新用户偏好设置并刷新状态。
   */
  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      await repository.updatePreferences(patch);
      await refresh();
    },
    [repository, refresh]
  );

  /**
   * 设置默认搜索引擎或站内检索模式。
   */
  const setDefaultSearchEngine = useCallback(
    async (engine: SearchEngineId) => {
      await updatePreferences({ defaultSearchEngine: engine });
    },
    [updatePreferences]
  );

  /**
   * 更新当前使用的主题强调色。
   */
  const setAccentTheme = useCallback(
    async (accentTheme: AccentTheme) => {
      await updatePreferences({ accentTheme });
    },
    [updatePreferences]
  );

  /**
   * 设置桌面端侧边栏的折叠状态。
   */
  const setSidebarCollapsed = useCallback(
    async (collapsed: boolean) => {
      await updatePreferences({ sidebarCollapsed: collapsed });
    },
    [updatePreferences]
  );

  /**
   * 切换全局默认视图模式（卡片 / 图标），并同步更新置顶区模式且保留其他分区的独立配置。
   */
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

  /**
   * 为指定分区（如置顶、某一级分类或隐藏区）单独设置视图模式（卡片 / 图标）。
   */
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

  /**
   * 翻转桌面端侧边栏的展开/收起状态。
   */
  const toggleSidebarCollapsed = useCallback(async () => {
    const current = dataset.preferences?.sidebarCollapsed ?? false;
    await updatePreferences({ sidebarCollapsed: !current });
  }, [dataset.preferences?.sidebarCollapsed, updatePreferences]);

  /**
   * 导出当前完整数据集（含本地私人项与偏好）为格式化 JSON 字符串。
   */
  const exportJson = useCallback(async () => {
    const fullDataset = await repository.getExportDataset();
    return serializeDataset(fullDataset);
  }, [repository]);

  /**
   * 导入外部 JSON 备份并合并到本地覆盖层，完成后刷新全局状态。
   */
  const importJson = useCallback(
    async (rawJson: unknown) => {
      const stats = await repository.importDataset(rawJson);
      await refresh();
      return stats;
    },
    [repository, refresh]
  );

  /**
   * 重置当前浏览器本地覆盖层并恢复至公开种子数据默认状态。
   */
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
