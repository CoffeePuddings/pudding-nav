import { z } from "zod";

/**
 * 当前数据结构版本号。
 * 未来无论增加字段、拆分表，还是迁移到数据库（Prisma / Drizzle / Supabase），
 * 都可以通过 schemaVersion + migration.ts 平滑升级历史备份数据。
 */
export const SCHEMA_VERSION = 1 as const;

/**
 * 支持多语言文本（静态/公开内容或用户自定义多语言，至少填写一种语言）或纯字符串。
 */
export const LocalizedTextSchema = z.union([
  z.string().min(1),
  z
    .object({
      "zh-CN": z.string().min(1).optional(),
      en: z.string().min(1).optional(),
      ja: z.string().min(1).optional(),
    })
    .refine(
      (val) => Boolean(val["zh-CN"] || val.en || val.ja),
      "At least one localized value is required"
    ),
]);

export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const VisibilitySchema = z.enum(["public", "private"]);
export type Visibility = z.infer<typeof VisibilitySchema>;

export const ViewModeSchema = z.enum(["card", "icon"]);
export type ViewMode = z.infer<typeof ViewModeSchema>;

export const SearchEngineIdSchema = z.enum([
  "local",
  "google",
  "bing",
  "duckduckgo",
  "github",
  "bilibili",
]);
export type SearchEngineId = z.infer<typeof SearchEngineIdSchema>;

export const ACCENT_THEMES = [
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
  "zinc",
] as const;

export const AccentThemeSchema = z.enum(ACCENT_THEMES);
export type AccentTheme = z.infer<typeof AccentThemeSchema>;

export const MAX_ICON_DATA_URL_LENGTH = 48_000;
export const STATIC_ICON_PATH_RE = /^\/favicons\/[a-zA-Z0-9._-]+$/;
export const ICON_DATA_URL_RE =
  /^data:image\/(png|jpeg|jpg|webp|svg\+xml|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/=]+$/;

/**
 * 图标来源校验（向后兼容 Schema v1）：
 * 1. 站内静态路径 `/favicons/...`
 * 2. 限体积的 Base64 Data URL（<= 48,000 字符，防止撑爆 localStorage）
 * 3. 标准 http(s):// 外部图标链接
 */
export const IconUrlSchema = z.union([
  z.string().regex(STATIC_ICON_PATH_RE),
  z.string().max(MAX_ICON_DATA_URL_LENGTH).regex(ICON_DATA_URL_RE),
  z
    .string()
    .url()
    .refine(
      (val) => /^https?:\/\//i.test(val),
      "Icon URL must use http:// or https://"
    ),
]);

export const NavCategorySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  parentId: z.string().min(1).optional(),
  name: LocalizedTextSchema,
  description: LocalizedTextSchema.optional(),
  icon: z.string().optional(),
  sortOrder: z.number().int().default(0),
  visibility: VisibilitySchema.default("public"),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type NavCategory = z.infer<typeof NavCategorySchema>;

export const NavItemSchema = z.object({
  id: z.string().min(1),
  categoryId: z.string().min(1),
  title: LocalizedTextSchema,
  description: LocalizedTextSchema.optional(),
  url: z.string().url(),
  iconUrl: IconUrlSchema.optional(),
  tags: z.array(z.string().min(1)).default([]),
  pinned: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  visibility: VisibilitySchema.default("public"),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type NavItem = z.infer<typeof NavItemSchema>;

export const UserPreferencesSchema = z.object({
  defaultSearchEngine: SearchEngineIdSchema.default("google"),
  openInNewTab: z.boolean().default(true),
  showClock: z.boolean().default(true),
  hiddenPublicItemIds: z.array(z.string()).default([]),
  hiddenPrivateItemIds: z.array(z.string()).default([]),
  deletedPublicItemIds: z.array(z.string()).default([]),
  accentTheme: AccentThemeSchema.default("sky"),
  sidebarCollapsed: z.boolean().default(false),
  viewMode: ViewModeSchema.default("card"),
  sectionViewModes: z.record(z.string(), ViewModeSchema).default({}),
  pinnedOrder: z.array(z.string()).default([]),
});

export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const NavDatasetSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  exportedAt: z.string().datetime(),
  app: z.literal("PuddingNav").default("PuddingNav"),
  categories: z.array(NavCategorySchema),
  items: z.array(NavItemSchema),
  preferences: UserPreferencesSchema.optional(),
});

export type NavDataset = z.infer<typeof NavDatasetSchema>;

/**
 * 个人浏览器本地覆盖层（保存在 localStorage，不会泄露到公开的静态仓库）。
 * 未来升级数据库版本时，可直接将此层数据导入用户账号下的 private 记录。
 */
export const LocalOverlaySchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  updatedAt: z.string().datetime(),
  customCategories: z.array(NavCategorySchema).default([]),
  categoryOverrides: z.record(z.string(), NavCategorySchema).default({}),
  customItems: z.array(NavItemSchema).default([]),
  itemOverrides: z.record(z.string(), NavItemSchema).default({}),
  pinnedOverrides: z.record(z.string(), z.boolean()).default({}),
  preferences: UserPreferencesSchema.default({
    defaultSearchEngine: "google",
    openInNewTab: true,
    showClock: true,
    hiddenPublicItemIds: [],
    hiddenPrivateItemIds: [],
    deletedPublicItemIds: [],
    accentTheme: "sky",
    sidebarCollapsed: false,
    viewMode: "card",
    sectionViewModes: {},
    pinnedOrder: [],
  }),
});

export type LocalOverlay = z.infer<typeof LocalOverlaySchema>;

export interface CreateNavCategoryInput {
  name: LocalizedText;
  description?: LocalizedText;
  parentId?: string;
  icon?: string;
  sortOrder?: number;
  visibility?: Visibility;
}

export interface UpdateNavCategoryInput {
  name: LocalizedText;
  description?: LocalizedText;
  parentId?: string;
  icon?: string;
  sortOrder?: number;
}

export interface CreateNavItemInput {
  categoryId: string;
  title: LocalizedText;
  description?: LocalizedText;
  url: string;
  iconUrl?: string;
  tags?: string[];
  pinned?: boolean;
  sortOrder?: number;
  visibility?: Visibility;
}

export interface UpdateNavItemInput {
  categoryId: string;
  title: LocalizedText;
  description?: LocalizedText;
  url: string;
  iconUrl?: string;
  tags?: string[];
  pinned?: boolean;
  sortOrder?: number;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  defaultSearchEngine: "google",
  openInNewTab: true,
  showClock: true,
  hiddenPublicItemIds: [],
  hiddenPrivateItemIds: [],
  deletedPublicItemIds: [],
  accentTheme: "sky",
  sidebarCollapsed: false,
  viewMode: "card",
  sectionViewModes: {},
  pinnedOrder: [],
};
