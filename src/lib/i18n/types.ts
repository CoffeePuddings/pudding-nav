import type { AccentTheme, LocalizedText } from "@/lib/data/schema";
import type { CategoryIconName } from "@/lib/icons";

export type Locale = "zh-CN" | "en" | "ja";

export const SUPPORTED_LOCALES: Locale[] = ["zh-CN", "en", "ja"];

export interface LocaleOption {
  code: Locale;
  label: string;
  shortLabel: string;
}

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  { code: "zh-CN", label: "简体中文", shortLabel: "中" },
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "ja", label: "日本語", shortLabel: "日" },
] as const;

export const LOCALE_META: Record<Locale, LocaleOption> = {
  "zh-CN": LOCALE_OPTIONS[0],
  en: LOCALE_OPTIONS[1],
  ja: LOCALE_OPTIONS[2],
};

export interface Dictionary {
  app: {
    name: string;
    tagline: string;
    staticModeBadge: string;
    footerNote: string;
  };
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
  };
  actions: {
    addBookmark: string;
    manageCategories: string;
    dataMigration: string;
    language: string;
    openMenu: string;
    closeMenu: string;
    collapseSidebar: string;
    expandSidebar: string;
    expandSubcategories: string;
    collapseSubcategories: string;
    navigation: string;
    accentTheme: string;
    appearance: string;
    viewMode: string;
    viewCard: string;
    viewIcon: string;
    moreActions: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    settings: string;
    backToTop: string;
    githubRepo: string;
    pin: string;
    unpin: string;
    editItem: string;
    hideItem: string;
    restoreItem: string;
    permanentDelete: string;
    deleteLocal: string;
    hidePublic: string;
    cancel: string;
    save: string;
    confirm: string;
    close: string;
    multilingual: string;
    sortCategories: string;
    sortCards: string;
    doneSorting: string;
    categorySortHint: string;
    cardSortHint: string;
    dropHereToMove: string;
  };
  search: {
    placeholder: string;
    localPlaceholder: string;
    submit: string;
    localEngine: string;
    searchEngine: string;
    matchCount: string;
    filterHint: string;
    clear: string;
  };
  filters: {
    all: string;
    groupedDisplay: string;
    subcategoryEmpty: string;
    pinnedOnly: string;
    privateOnly: string;
    hiddenOnly: string;
    publicBadge: string;
    privateBadge: string;
    emptyTitle: string;
    emptyDesc: string;
    pinnedSection: string;
    allSection: string;
    hiddenSection: string;
    hiddenDesc: string;
    hiddenEmptyTitle: string;
    hiddenEmptyDesc: string;
    permanentDeleteTitle: string;
    permanentDeleteConfirm: string;
    permanentDeletePublicNote: string;
  };
  accents: Record<AccentTheme, string>;
  addModal: {
    title: string;
    subtitle: string;
    editTitle: string;
    editPrivateSubtitle: string;
    editPublicSubtitle: string;
    saveChanges: string;
    fieldTitle: string;
    fieldTitlePlaceholder: string;
    fieldUrl: string;
    fieldUrlPlaceholder: string;
    fieldCategory: string;
    fieldDesc: string;
    fieldDescPlaceholder: string;
    fieldTags: string;
    fieldTagsPlaceholder: string;
    fieldSortOrder: string;
    fieldSortOrderPlaceholder: string;
    sortOrderError: string;
    fieldIconUrl: string;
    fieldIconUrlPlaceholder: string;
    uploadIcon: string;
    localIconReady: string;
    clearIcon: string;
    iconUploadError: string;
    fieldPinned: string;
    quickNewCategory: string;
    createAndSelect: string;
    asRootCategory: string;
    categoryNamePlaceholder: string;
    categoryNameError: string;
    urlError: string;
    iconUrlError: string;
    titleError: string;
  };
  categoryModal: {
    title: string;
    subtitle: string;
    addSectionTitle: string;
    editSectionTitle: string;
    parentCategory: string;
    asRootCategory: string;
    categoryName: string;
    categoryNamePlaceholder: string;
    categoryDesc: string;
    categoryDescPlaceholder: string;
    categorySortOrder: string;
    categorySortOrderPlaceholder: string;
    sortOrderError: string;
    sortOrderBadge: string;
    categoryIcon: string;
    addButton: string;
    saveChangesButton: string;
    cancelEditButton: string;
    categoryCreated: string;
    categoryUpdated: string;
    categoryNameError: string;
    customCategoriesList: string;
    allCategoriesList: string;
    noCustomCategories: string;
    rootBadge: string;
    childOfBadge: string;
    builtInBadge: string;
    bookmarkCount: string;
    editCategory: string;
    deleteCategory: string;
    deleteCategoryTitle: string;
    deleteCategoryConfirm: string;
    iconLabels: Record<CategoryIconName, string>;
  };
  migrationModal: {
    title: string;
    subtitle: string;
    exportTitle: string;
    exportDesc: string;
    exportButton: string;
    importTitle: string;
    importDesc: string;
    importButton: string;
    resetTitle: string;
    resetDesc: string;
    resetButton: string;
    resetConfirm: string;
    importSuccess: string;
    importFailed: string;
    resetSuccess: string;
  };
}

/**
 * 根据当前界面语言解析 `LocalizedText`（支持纯字符串或按语言映射的对象）。
 * 若目标语言缺失，则按 `zh-CN -> en -> ja` 的顺序自动回退。
 */
export function resolveLocalizedText(
  value: LocalizedText | undefined,
  locale: Locale
): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  const localized = value[locale];
  if (localized) return localized;
  return value["zh-CN"] ?? value.en ?? value.ja ?? "";
}
