import {
  DEFAULT_PREFERENCES,
  LocalOverlaySchema,
  SCHEMA_VERSION,
  type CreateNavCategoryInput,
  type CreateNavItemInput,
  type LocalOverlay,
  type LocalizedText,
  type NavCategory,
  type NavDataset,
  type NavItem,
  type UpdateNavCategoryInput,
  type UpdateNavItemInput,
  type UserPreferences,
} from "./schema";
import { migrateAndValidateDataset } from "./migration";

const LOCAL_STORAGE_KEY = "puddingnav:overlay:v1";

/**
 * 数据访问抽象层（Repository Pattern）。
 *
 * 为什么即使现在是纯静态版，接口方法也全部设计成 Promise？
 * 因为未来升级到数据库版本（Prisma / Drizzle / Supabase / Next.js Route Handlers）时，
 * 只需要新增一个 `ApiNavRepository implements NavRepository`，
 * 上层 React Hooks 和所有 UI 组件几乎一行都不用改！
 */
export interface NavRepository {
  getDataset(): Promise<NavDataset>;
  getHiddenItems(): Promise<NavItem[]>;
  addCategory(input: CreateNavCategoryInput): Promise<NavCategory>;
  updateCategory(
    id: string,
    input: UpdateNavCategoryInput
  ): Promise<NavCategory | null>;
  deleteCategory(id: string): Promise<void>;
  reorderCategories(orderedIds: string[]): Promise<void>;
  addItem(input: CreateNavItemInput): Promise<NavItem>;
  updateItem(id: string, input: UpdateNavItemInput): Promise<NavItem | null>;
  reorderItems(
    updates: Array<{ id: string; sortOrder: number; categoryId?: string }>
  ): Promise<void>;
  hideItem(id: string): Promise<void>;
  restoreItem(id: string): Promise<void>;
  permanentlyDeleteItem(id: string): Promise<void>;
  togglePin(id: string): Promise<void>;
  updatePreferences(patch: Partial<UserPreferences>): Promise<UserPreferences>;
  importDataset(
    rawJson: unknown
  ): Promise<{ importedItems: number; importedCategories: number }>;
  resetLocalOverlay(): Promise<void>;
  getExportDataset(): Promise<NavDataset>;
}

/**
 * 将 `seed.preferences` 与代码兜底 `DEFAULT_PREFERENCES` 深度合并，确保新旧字段均安全初始化。
 */
function resolveBasePreferences(
  seedPreferences?: UserPreferences
): UserPreferences {
  return {
    ...DEFAULT_PREFERENCES,
    ...seedPreferences,
    hiddenPublicItemIds: [
      ...(seedPreferences?.hiddenPublicItemIds ??
        DEFAULT_PREFERENCES.hiddenPublicItemIds),
    ],
    hiddenPrivateItemIds: [
      ...(seedPreferences?.hiddenPrivateItemIds ??
        DEFAULT_PREFERENCES.hiddenPrivateItemIds),
    ],
    deletedPublicItemIds: [
      ...(seedPreferences?.deletedPublicItemIds ??
        DEFAULT_PREFERENCES.deletedPublicItemIds),
    ],
    sectionViewModes: {
      ...DEFAULT_PREFERENCES.sectionViewModes,
      ...(seedPreferences?.sectionViewModes ?? {}),
    },
    pinnedOrder: [
      ...(seedPreferences?.pinnedOrder ?? DEFAULT_PREFERENCES.pinnedOrder),
    ],
  };
}

/**
 * 构造一份空白的本地覆盖层对象（仅在未写入 localStorage 或需重建默认覆盖层时使用）。
 */
function createEmptyOverlay(seedPreferences?: UserPreferences): LocalOverlay {
  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    customCategories: [],
    categoryOverrides: {},
    customItems: [],
    itemOverrides: {},
    pinnedOverrides: {},
    preferences: resolveBasePreferences(seedPreferences),
  };
}

/**
 * 为新建本地分类或私人书签生成带前缀的短唯一 ID。
 */
function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * 根据分类多语言名称生成不与已有分类冲突的 URL 友好型 `slug`。
 */
function createCategorySlug(
  name: LocalizedText,
  id: string,
  existing: NavCategory[]
): string {
  const rawName =
    typeof name === "string"
      ? name
      : name.en || name["zh-CN"] || name.ja || "";
  const normalized = rawName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const baseSlug = normalized || id.replace(/_/g, "-");
  const existingSlugs = new Set(existing.map((c) => c.slug));
  if (!existingSlugs.has(baseSlug)) return baseSlug;
  return `${baseSlug}-${id.slice(-4)}`;
}

/**
 * 在导入 JSON 时判断内置公开分类是否被用户修改过，以便仅记录产生差异的本地覆盖项。
 */
function isPublicCategoryModified(
  imported: NavCategory,
  seed: NavCategory
): boolean {
  return (
    (imported.parentId ?? "") !== (seed.parentId ?? "") ||
    (imported.icon ?? "") !== (seed.icon ?? "") ||
    imported.sortOrder !== seed.sortOrder ||
    JSON.stringify(imported.name) !== JSON.stringify(seed.name) ||
    JSON.stringify(imported.description ?? null) !==
      JSON.stringify(seed.description ?? null)
  );
}

/**
 * 在导入 JSON 时判断内置公开书签是否被修改过（如标题、分类、链接或排序变化）。
 */
function isPublicItemModified(imported: NavItem, seed: NavItem): boolean {
  return (
    imported.categoryId !== seed.categoryId ||
    imported.url !== seed.url ||
    (imported.iconUrl ?? "") !== (seed.iconUrl ?? "") ||
    imported.pinned !== seed.pinned ||
    imported.sortOrder !== seed.sortOrder ||
    JSON.stringify(imported.title) !== JSON.stringify(seed.title) ||
    JSON.stringify(imported.description ?? null) !==
      JSON.stringify(seed.description ?? null) ||
    JSON.stringify(imported.tags) !== JSON.stringify(seed.tags)
  );
}

/**
 * 静态公开数据 + 本地浏览器私有覆盖层（Hybrid）实现：
 * - 公开访问者：看到 seedDataset 中的公开分类与公开书签
 * - 你自己的浏览器起始页：额外叠加 localStorage 中的私有书签、隐藏/彻底删除记录、置顶与主题偏好
 */
export class StaticHybridNavRepository implements NavRepository {
  private readonly seed: NavDataset;

  /**
   * 注入构建期传入的公开静态种子数据集初始化仓储实例。
   */
  constructor(seed: NavDataset) {
    this.seed = seed;
  }

  /**
   * 从浏览器 `localStorage` 读取并校验本地覆盖层数据；异常或首次访问时回退为默认覆盖层。
   */
  private readOverlay(): LocalOverlay {
    if (typeof window === "undefined") {
      return createEmptyOverlay(this.seed.preferences);
    }

    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!raw) return createEmptyOverlay(this.seed.preferences);
      const parsed = LocalOverlaySchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return createEmptyOverlay(this.seed.preferences);
      return parsed.data;
    } catch {
      return createEmptyOverlay(this.seed.preferences);
    }
  }

  /**
   * 更新版本号与修改时间并将本地覆盖层序列化写入 `localStorage`。
   */
  private writeOverlay(overlay: LocalOverlay): void {
    if (typeof window === "undefined") return;
    const next: LocalOverlay = {
      ...overlay,
      schemaVersion: SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
  }

  /**
   * 合并公开分类、公开分类本地覆写与用户新增自定义分类，并按 `sortOrder` 升序排列。
   */
  private buildMergedCategories(overlay: LocalOverlay): NavCategory[] {
    const categoryMap = new Map<string, NavCategory>();
    for (const cat of this.seed.categories) {
      categoryMap.set(cat.id, overlay.categoryOverrides[cat.id] ?? cat);
    }
    for (const cat of overlay.customCategories) {
      categoryMap.set(cat.id, cat);
    }
    return Array.from(categoryMap.values()).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
  }

  /**
   * 合并当前可见书签列表（过滤已隐藏与已彻底删除项，叠加编辑覆写与置顶状态）并按 `sortOrder` 排序。
   */
  private buildVisibleItems(overlay: LocalOverlay): NavItem[] {
    const hiddenPublicSet = new Set(overlay.preferences.hiddenPublicItemIds);
    const deletedPublicSet = new Set(overlay.preferences.deletedPublicItemIds);
    const hiddenPrivateSet = new Set(overlay.preferences.hiddenPrivateItemIds);

    const itemMap = new Map<string, NavItem>();
    for (const item of this.seed.items) {
      if (hiddenPublicSet.has(item.id) || deletedPublicSet.has(item.id)) {
        continue;
      }
      const baseItem = overlay.itemOverrides[item.id] ?? item;
      const pinnedOverride = overlay.pinnedOverrides[item.id];
      itemMap.set(item.id, {
        ...baseItem,
        pinned:
          pinnedOverride !== undefined ? pinnedOverride : baseItem.pinned,
      });
    }
    for (const item of overlay.customItems) {
      if (hiddenPrivateSet.has(item.id)) continue;
      const pinnedOverride = overlay.pinnedOverrides[item.id];
      itemMap.set(item.id, {
        ...item,
        pinned: pinnedOverride !== undefined ? pinnedOverride : item.pinned,
      });
    }

    return Array.from(itemMap.values()).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
  }

  /**
   * 获取合并后的完整导航数据集（含分类、可见书签及用户偏好）。
   */
  async getDataset(): Promise<NavDataset> {
    const overlay = this.readOverlay();
    return {
      schemaVersion: SCHEMA_VERSION,
      app: "PuddingNav",
      exportedAt: new Date().toISOString(),
      categories: this.buildMergedCategories(overlay),
      items: this.buildVisibleItems(overlay),
      preferences: overlay.preferences,
    };
  }

  /**
   * 获取所有已被隐藏但未彻底删除的公开/私人书签列表（供“已隐藏”视图展示与恢复）。
   */
  async getHiddenItems(): Promise<NavItem[]> {
    const overlay = this.readOverlay();
    const hiddenPublicSet = new Set(overlay.preferences.hiddenPublicItemIds);
    const deletedPublicSet = new Set(overlay.preferences.deletedPublicItemIds);
    const hiddenPrivateSet = new Set(overlay.preferences.hiddenPrivateItemIds);

    const hiddenMap = new Map<string, NavItem>();
    for (const item of this.seed.items) {
      if (hiddenPublicSet.has(item.id) && !deletedPublicSet.has(item.id)) {
        hiddenMap.set(item.id, overlay.itemOverrides[item.id] ?? item);
      }
    }
    for (const item of overlay.customItems) {
      if (hiddenPrivateSet.has(item.id)) {
        hiddenMap.set(item.id, item);
      }
    }

    return Array.from(hiddenMap.values()).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
  }

  /**
   * 新增自定义分类（支持一级或二级），自动分配唯一 ID、slug 与默认排序值。
   */
  async addCategory(input: CreateNavCategoryInput): Promise<NavCategory> {
    const overlay = this.readOverlay();
    const mergedCategories = this.buildMergedCategories(overlay);
    const parentId = input.parentId?.trim() || undefined;

    if (parentId) {
      const parent = mergedCategories.find((cat) => cat.id === parentId);
      if (!parent || parent.parentId) {
        throw new Error("Invalid parent category");
      }
    }

    const siblings = mergedCategories.filter(
      (cat) => (cat.parentId || undefined) === parentId
    );
    const maxSortOrder = siblings.reduce(
      (max, cat) => Math.max(max, cat.sortOrder),
      0
    );

    const defaultSortOrder = siblings.length > 0 ? maxSortOrder + 10 : 100;
    const resolvedSortOrder =
      input.sortOrder !== undefined && Number.isFinite(input.sortOrder)
        ? Math.trunc(input.sortOrder)
        : defaultSortOrder;

    const now = new Date().toISOString();
    const id = generateId("cat_local");
    const newCategory: NavCategory = {
      id,
      slug: createCategorySlug(input.name, id, mergedCategories),
      parentId,
      name: input.name,
      description: input.description,
      icon: input.icon?.trim() || "folder",
      sortOrder: resolvedSortOrder,
      visibility: input.visibility ?? "private",
      createdAt: now,
      updatedAt: now,
    };

    overlay.customCategories.push(newCategory);
    this.writeOverlay(overlay);
    return newCategory;
  }

  /**
   * 更新指定分类（自定义分类直接修改；内置公开分类则写入本地 `categoryOverrides`）。
   */
  async updateCategory(
    id: string,
    input: UpdateNavCategoryInput
  ): Promise<NavCategory | null> {
    const overlay = this.readOverlay();
    const mergedCategories = this.buildMergedCategories(overlay);
    const hasChildren = mergedCategories.some((cat) => cat.parentId === id);
    const nextParentId = input.parentId?.trim() || undefined;

    if (nextParentId) {
      if (nextParentId === id || hasChildren) {
        throw new Error("Invalid parent category");
      }
      const parent = mergedCategories.find((cat) => cat.id === nextParentId);
      if (!parent || parent.parentId) {
        throw new Error("Invalid parent category");
      }
    }

    const now = new Date().toISOString();
    const customIndex = overlay.customCategories.findIndex(
      (cat) => cat.id === id
    );
    if (customIndex !== -1) {
      const existing = overlay.customCategories[customIndex];
      const nextSortOrder =
        input.sortOrder !== undefined && Number.isFinite(input.sortOrder)
          ? Math.trunc(input.sortOrder)
          : existing.sortOrder;
      const updated: NavCategory = {
        ...existing,
        name: input.name,
        description: input.description,
        parentId: nextParentId,
        icon: input.icon?.trim() || existing.icon || "folder",
        sortOrder: nextSortOrder,
        updatedAt: now,
      };
      overlay.customCategories[customIndex] = updated;
      this.writeOverlay(overlay);
      return updated;
    }

    const seedCategory = this.seed.categories.find((cat) => cat.id === id);
    if (seedCategory) {
      const base = overlay.categoryOverrides[id] ?? seedCategory;
      const nextSortOrder =
        input.sortOrder !== undefined && Number.isFinite(input.sortOrder)
          ? Math.trunc(input.sortOrder)
          : base.sortOrder;
      const updated: NavCategory = {
        ...base,
        id: seedCategory.id,
        slug: seedCategory.slug,
        visibility: "public",
        createdAt: seedCategory.createdAt,
        sortOrder: nextSortOrder,
        name: input.name,
        description: input.description,
        parentId: nextParentId,
        icon: input.icon?.trim() || base.icon || "folder",
        updatedAt: now,
      };
      overlay.categoryOverrides[id] = updated;
      this.writeOverlay(overlay);
      return updated;
    }

    return null;
  }

  /**
   * 删除自定义分类及其子分类，并将旗下关联书签安全迁移至父级或首个可用兜底分类。
   */
  async deleteCategory(id: string): Promise<void> {
    const overlay = this.readOverlay();
    const target = overlay.customCategories.find((cat) => cat.id === id);
    if (!target) {
      return;
    }

    const deletedIds = new Set<string>([target.id]);
    if (!target.parentId) {
      for (const cat of overlay.customCategories) {
        if (cat.parentId === target.id) {
          deletedIds.add(cat.id);
        }
      }
    }

    overlay.customCategories = overlay.customCategories.filter(
      (cat) => !deletedIds.has(cat.id)
    );

    if (overlay.preferences.sectionViewModes) {
      for (const deletedId of deletedIds) {
        delete overlay.preferences.sectionViewModes[deletedId];
      }
    }

    const remainingCategories = this.buildMergedCategories(overlay);
    const fallbackCategoryId = target.parentId
      ? (remainingCategories.find((cat) => cat.id === target.parentId)?.id ??
        remainingCategories.find((cat) => !cat.parentId)?.id ??
        remainingCategories[0]?.id)
      : (remainingCategories.find((cat) => !cat.parentId)?.id ??
        remainingCategories[0]?.id);

    if (fallbackCategoryId) {
      overlay.customItems = overlay.customItems.map((item) =>
        deletedIds.has(item.categoryId)
          ? { ...item, categoryId: fallbackCategoryId }
          : item
      );
      for (const [itemId, overridden] of Object.entries(overlay.itemOverrides)) {
        if (deletedIds.has(overridden.categoryId)) {
          overlay.itemOverrides[itemId] = {
            ...overridden,
            categoryId: fallbackCategoryId,
          };
        }
      }
    }

    this.writeOverlay(overlay);
  }

  /**
   * 按传入 ID 顺序重排同级分类，将 `sortOrder` 规范更新为 `10, 20, 30...`。
   */
  async reorderCategories(orderedIds: string[]): Promise<void> {
    if (orderedIds.length === 0) return;
    const overlay = this.readOverlay();
    const now = new Date().toISOString();

    orderedIds.forEach((id, index) => {
      const nextSortOrder = (index + 1) * 10;
      const customIndex = overlay.customCategories.findIndex(
        (cat) => cat.id === id
      );
      if (customIndex !== -1) {
        overlay.customCategories[customIndex] = {
          ...overlay.customCategories[customIndex],
          sortOrder: nextSortOrder,
          updatedAt: now,
        };
        return;
      }

      const seedCat = this.seed.categories.find((cat) => cat.id === id);
      if (seedCat) {
        const base = overlay.categoryOverrides[id] ?? seedCat;
        overlay.categoryOverrides[id] = {
          ...base,
          id: seedCat.id,
          slug: seedCat.slug,
          visibility: "public",
          createdAt: seedCat.createdAt,
          sortOrder: nextSortOrder,
          updatedAt: now,
        };
      }
    });

    this.writeOverlay(overlay);
  }

  /**
   * 新增本地私人书签并持久化到本地覆盖层。
   */
  async addItem(input: CreateNavItemInput): Promise<NavItem> {
    const overlay = this.readOverlay();
    const now = new Date().toISOString();
    const resolvedSortOrder =
      input.sortOrder !== undefined && Number.isFinite(input.sortOrder)
        ? Math.trunc(input.sortOrder)
        : overlay.customItems.length + 100;

    const newItem: NavItem = {
      id: generateId("local"),
      categoryId: input.categoryId,
      title: input.title,
      description: input.description,
      url: input.url,
      iconUrl: input.iconUrl,
      tags: input.tags ?? [],
      pinned: input.pinned ?? false,
      sortOrder: resolvedSortOrder,
      visibility: input.visibility ?? "private",
      createdAt: now,
      updatedAt: now,
    };

    overlay.customItems.push(newItem);
    this.writeOverlay(overlay);
    return newItem;
  }

  /**
   * 更新书签属性（私人书签直接更新；公开书签则写入 `itemOverrides` 并同步清理独立置顶覆写）。
   */
  async updateItem(
    id: string,
    input: UpdateNavItemInput
  ): Promise<NavItem | null> {
    const overlay = this.readOverlay();
    const now = new Date().toISOString();

    const customIndex = overlay.customItems.findIndex((item) => item.id === id);
    if (customIndex !== -1) {
      const existing = overlay.customItems[customIndex];
      const nextSortOrder =
        input.sortOrder !== undefined && Number.isFinite(input.sortOrder)
          ? Math.trunc(input.sortOrder)
          : existing.sortOrder;
      const updated: NavItem = {
        ...existing,
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        url: input.url,
        iconUrl: input.iconUrl,
        tags: input.tags ?? existing.tags,
        pinned: input.pinned ?? existing.pinned,
        sortOrder: nextSortOrder,
        updatedAt: now,
      };
      overlay.customItems[customIndex] = updated;
      delete overlay.pinnedOverrides[id];
      this.writeOverlay(overlay);
      return updated;
    }

    const seedItem = this.seed.items.find((item) => item.id === id);
    if (seedItem) {
      const base = overlay.itemOverrides[id] ?? seedItem;
      const nextSortOrder =
        input.sortOrder !== undefined && Number.isFinite(input.sortOrder)
          ? Math.trunc(input.sortOrder)
          : base.sortOrder;
      const updated: NavItem = {
        ...base,
        id: seedItem.id,
        visibility: "public",
        createdAt: seedItem.createdAt,
        sortOrder: nextSortOrder,
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        url: input.url,
        iconUrl: input.iconUrl,
        tags: input.tags ?? base.tags,
        pinned: input.pinned ?? base.pinned,
        updatedAt: now,
      };
      overlay.itemOverrides[id] = updated;
      delete overlay.pinnedOverrides[id];
      this.writeOverlay(overlay);
      return updated;
    }

    return null;
  }

  /**
   * 批量更新拖拽排序后的书签 `sortOrder` 及跨分类拖拽时的新 `categoryId`。
   */
  async reorderItems(
    updates: Array<{ id: string; sortOrder: number; categoryId?: string }>
  ): Promise<void> {
    if (updates.length === 0) return;
    const overlay = this.readOverlay();
    const now = new Date().toISOString();

    for (const update of updates) {
      const nextSortOrder = Math.trunc(update.sortOrder);
      const customIndex = overlay.customItems.findIndex(
        (item) => item.id === update.id
      );
      if (customIndex !== -1) {
        const existing = overlay.customItems[customIndex];
        overlay.customItems[customIndex] = {
          ...existing,
          categoryId: update.categoryId ?? existing.categoryId,
          sortOrder: nextSortOrder,
          updatedAt: now,
        };
        continue;
      }

      const seedItem = this.seed.items.find((item) => item.id === update.id);
      if (seedItem) {
        const base = overlay.itemOverrides[update.id] ?? seedItem;
        overlay.itemOverrides[update.id] = {
          ...base,
          id: seedItem.id,
          visibility: "public",
          createdAt: seedItem.createdAt,
          categoryId: update.categoryId ?? base.categoryId,
          sortOrder: nextSortOrder,
          updatedAt: now,
        };
      }
    }

    this.writeOverlay(overlay);
  }

  /**
   * 将指定书签移入当前浏览器的隐藏列表（区别于彻底删除，可随时恢复）。
   */
  async hideItem(id: string): Promise<void> {
    const overlay = this.readOverlay();
    const isCustom = overlay.customItems.some((item) => item.id === id);

    if (isCustom) {
      if (!overlay.preferences.hiddenPrivateItemIds.includes(id)) {
        overlay.preferences.hiddenPrivateItemIds.push(id);
      }
    } else if (
      !overlay.preferences.deletedPublicItemIds.includes(id) &&
      !overlay.preferences.hiddenPublicItemIds.includes(id)
    ) {
      overlay.preferences.hiddenPublicItemIds.push(id);
    }

    delete overlay.pinnedOverrides[id];
    this.writeOverlay(overlay);
  }

  /**
   * 将已隐藏的书签从隐藏列表中移除，恢复在主导航展示。
   */
  async restoreItem(id: string): Promise<void> {
    const overlay = this.readOverlay();
    overlay.preferences.hiddenPublicItemIds =
      overlay.preferences.hiddenPublicItemIds.filter((itemId) => itemId !== id);
    overlay.preferences.hiddenPrivateItemIds =
      overlay.preferences.hiddenPrivateItemIds.filter(
        (itemId) => itemId !== id
      );
    this.writeOverlay(overlay);
  }

  /**
   * 彻底删除书签：私人书签直接物理移除；公开书签记录到 `deletedPublicItemIds` 永久屏蔽。
   */
  async permanentlyDeleteItem(id: string): Promise<void> {
    const overlay = this.readOverlay();
    const isCustom = overlay.customItems.some((item) => item.id === id);

    if (isCustom) {
      overlay.customItems = overlay.customItems.filter(
        (item) => item.id !== id
      );
      overlay.preferences.hiddenPrivateItemIds =
        overlay.preferences.hiddenPrivateItemIds.filter(
          (itemId) => itemId !== id
        );
    } else {
      overlay.preferences.hiddenPublicItemIds =
        overlay.preferences.hiddenPublicItemIds.filter(
          (itemId) => itemId !== id
        );
      if (!overlay.preferences.deletedPublicItemIds.includes(id)) {
        overlay.preferences.deletedPublicItemIds.push(id);
      }
    }

    delete overlay.pinnedOverrides[id];
    delete overlay.itemOverrides[id];
    this.writeOverlay(overlay);
  }

  /**
   * 切换书签的置顶状态，并将结果写入 `pinnedOverrides`。
   */
  async togglePin(id: string): Promise<void> {
    const dataset = await this.getDataset();
    const target = dataset.items.find((item) => item.id === id);
    if (!target) return;

    const overlay = this.readOverlay();
    overlay.pinnedOverrides[id] = !target.pinned;
    this.writeOverlay(overlay);
  }

  /**
   * 局部更新用户偏好设置（搜索引擎、主题色、侧边栏折叠、视图模式、置顶排序等）。
   */
  async updatePreferences(
    patch: Partial<UserPreferences>
  ): Promise<UserPreferences> {
    const overlay = this.readOverlay();
    overlay.preferences = {
      ...overlay.preferences,
      ...patch,
    };
    this.writeOverlay(overlay);
    return overlay.preferences;
  }

  /**
   * 校验、迁移并合并导入的 JSON 数据集，将私人项与对公开项的变更分别写入本地覆盖层。
   */
  async importDataset(
    rawJson: unknown
  ): Promise<{ importedItems: number; importedCategories: number }> {
    const result = migrateAndValidateDataset(rawJson);
    if (!result.ok) {
      throw new Error(result.error);
    }

    const { dataset } = result;
    const overlay = this.readOverlay();

    const seedCatMap = new Map(this.seed.categories.map((c) => [c.id, c]));
    const seedItemMap = new Map(this.seed.items.map((i) => [i.id, i]));

    const newCustomCategories = dataset.categories.filter(
      (cat) => !seedCatMap.has(cat.id)
    );
    const importedPublicCategoryOverrides = dataset.categories.filter((cat) => {
      const seedCat = seedCatMap.get(cat.id);
      return (
        seedCat !== undefined &&
        cat.visibility !== "private" &&
        isPublicCategoryModified(cat, seedCat)
      );
    });
    const newCustomItems = dataset.items.filter(
      (item) => !seedItemMap.has(item.id) || item.visibility === "private"
    );
    const importedPublicOverrides = dataset.items.filter((item) => {
      const seedItem = seedItemMap.get(item.id);
      return (
        seedItem !== undefined &&
        item.visibility !== "private" &&
        isPublicItemModified(item, seedItem)
      );
    });

    // 合并导入项，避免重复 id
    const catMap = new Map(overlay.customCategories.map((c) => [c.id, c]));
    for (const cat of newCustomCategories) {
      catMap.set(cat.id, cat);
    }

    for (const cat of importedPublicCategoryOverrides) {
      overlay.categoryOverrides[cat.id] = cat;
    }

    const itemMap = new Map(overlay.customItems.map((i) => [i.id, i]));
    for (const item of newCustomItems) {
      itemMap.set(item.id, item);
    }

    for (const item of importedPublicOverrides) {
      overlay.itemOverrides[item.id] = item;
    }

    overlay.customCategories = Array.from(catMap.values());
    overlay.customItems = Array.from(itemMap.values());
    if (dataset.preferences) {
      overlay.preferences = {
        ...overlay.preferences,
        ...dataset.preferences,
      };
    }

    this.writeOverlay(overlay);
    return {
      importedItems: newCustomItems.length,
      importedCategories: newCustomCategories.length,
    };
  }

  /**
   * 清空 `localStorage` 中的本机覆盖层，恢复为 `nav-seed.json` 公开默认状态。
   */
  async resetLocalOverlay(): Promise<void> {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  }

  /**
   * 汇总可见书签、隐藏的私人书签、合并分类与偏好，组装为可导出的完整数据集。
   */
  async getExportDataset(): Promise<NavDataset> {
    const overlay = this.readOverlay();
    const visibleItems = this.buildVisibleItems(overlay);
    const hiddenPrivateSet = new Set(overlay.preferences.hiddenPrivateItemIds);

    const itemMap = new Map<string, NavItem>();
    for (const item of visibleItems) {
      itemMap.set(item.id, item);
    }
    for (const item of overlay.customItems) {
      if (hiddenPrivateSet.has(item.id) && !itemMap.has(item.id)) {
        itemMap.set(item.id, item);
      }
    }

    const items = Array.from(itemMap.values()).sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });

    return {
      schemaVersion: SCHEMA_VERSION,
      app: "PuddingNav",
      exportedAt: new Date().toISOString(),
      categories: this.buildMergedCategories(overlay),
      items,
      preferences: overlay.preferences,
    };
  }
}
