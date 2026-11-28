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
    parentCategory: string;
    asRootCategory: string;
    categoryName: string;
    categoryNamePlaceholder: string;
    categoryDesc: string;
    categoryDescPlaceholder: string;
    categoryIcon: string;
    addButton: string;
    categoryCreated: string;
    categoryNameError: string;
    customCategoriesList: string;
    noCustomCategories: string;
    rootBadge: string;
    childOfBadge: string;
    bookmarkCount: string;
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

export const dictionaries: Record<Locale, Dictionary> = {
  "zh-CN": {
    app: {
      name: "PuddingNav",
      tagline: "公开导航与个人浏览器起始页",
      staticModeBadge: "静态 + 本地私有层",
      footerNote: "PuddingNav · 纯静态构建，预留 Schema v1 数据迁移层",
    },
    greetings: {
      morning: "早安，开始今天的好状态",
      afternoon: "下午好，保持专注与节奏",
      evening: "晚上好，探索一点新灵感",
    },
    actions: {
      addBookmark: "添加私人书签",
      manageCategories: "新增/管理分类",
      dataMigration: "数据与迁移",
      language: "切换语言",
      openMenu: "打开导航菜单",
      closeMenu: "关闭导航菜单",
      collapseSidebar: "收起侧边栏",
      expandSidebar: "展开侧边栏",
      expandSubcategories: "展开子分类",
      collapseSubcategories: "收起子分类",
      navigation: "导航分类",
      accentTheme: "主题色",
      appearance: "外观",
      viewMode: "视图模式",
      viewCard: "卡片",
      viewIcon: "图标",
      moreActions: "更多操作",
      themeLight: "浅色",
      themeDark: "深色",
      themeSystem: "跟随系统",
      settings: "设置",
      backToTop: "回到顶部",
      githubRepo: "GitHub 仓库",
      pin: "置顶",
      unpin: "取消置顶",
      editItem: "编辑",
      hideItem: "隐藏书签",
      restoreItem: "恢复显示",
      permanentDelete: "彻底删除",
      deleteLocal: "删除本地书签",
      hidePublic: "在当前浏览器隐藏",
      cancel: "取消",
      save: "保存",
      confirm: "确认",
      close: "关闭",
    },
    search: {
      placeholder: "输入关键词搜索网页（按 / 聚焦）",
      localPlaceholder: "搜索站内书签名称、简介、网址或标签（支持空格多关键词，按 / 聚焦）",
      submit: "搜索",
      localEngine: "站内",
      searchEngine: "搜索引擎",
      matchCount: "{count} 项",
      filterHint: "同时匹配下方书签",
      clear: "清空",
    },
    filters: {
      all: "全部",
      pinnedOnly: "仅看置顶",
      privateOnly: "仅看本地私人",
      hiddenOnly: "已隐藏",
      publicBadge: "公开",
      privateBadge: "本地私人",
      emptyTitle: "没有找到匹配的书签",
      emptyDesc: "试试切换分类、清空搜索词，或者点击右下角设置按钮添加一个私人书签。",
      pinnedSection: "置顶常用",
      allSection: "全部导航",
      hiddenSection: "已隐藏书签",
      hiddenDesc: "已隐藏的书签不会出现在主导航中，你可以随时恢复或彻底删除。",
      hiddenEmptyTitle: "暂无已隐藏的书签",
      hiddenEmptyDesc: "在主导航中点击任意书签卡片右上角的隐藏图标，即可将其移入此处。",
      permanentDeleteTitle: "彻底删除书签",
      permanentDeleteConfirm: "确定要彻底删除「{title}」吗？此操作无法撤销。",
      permanentDeletePublicNote: "（公开内置书签将在当前浏览器中永久隐藏，如需找回可在数据迁移中重置本地数据。）",
    },
    accents: {
      red: "正红",
      orange: "活力橙",
      amber: "琥珀",
      yellow: "明黄",
      lime: "青柠",
      green: "纯绿",
      emerald: "翠绿",
      teal: "水鸭青",
      cyan: "青蓝",
      sky: "浅蓝",
      blue: "晴空蓝",
      indigo: "靛蓝",
      violet: "紫罗兰",
      purple: "深紫",
      fuchsia: "品红",
      pink: "粉红",
      rose: "玫红",
      zinc: "极简灰",
    },
    addModal: {
      title: "添加私人书签（仅保存在当前浏览器）",
      subtitle: "保存在 localStorage 中，公开访问者不可见；未来升级数据库时可一键导出迁移。",
      editTitle: "编辑书签",
      editPrivateSubtitle: "修改后保存在当前浏览器，支持随时导出备份。",
      editPublicSubtitle: "公开书签的修改仅保存在当前浏览器本地覆盖层，导出备份时会一并保留。",
      saveChanges: "保存修改",
      fieldTitle: "站点名称",
      fieldTitlePlaceholder: "例如：公司内网 / 个人笔记",
      fieldUrl: "网址 URL",
      fieldUrlPlaceholder: "https://example.com",
      fieldCategory: "所属分类",
      fieldDesc: "简短说明（可选）",
      fieldDescPlaceholder: "一句话记住这个网站的用途",
      fieldTags: "标签（用逗号分隔，可选）",
      fieldTagsPlaceholder: "例如：工作, 常用",
      fieldIconUrl: "自定义图标 URL（可选）",
      fieldIconUrlPlaceholder: "留空自动获取，或填写 https://.../icon.png",
      uploadIcon: "上传图标",
      localIconReady: "已上传本地图标 ({size} KB)",
      clearIcon: "清除本地图标",
      iconUploadError: "图标处理失败，请更换有效图片或减小文件体积",
      fieldPinned: "添加到置顶常用",
      quickNewCategory: "新建分类",
      createAndSelect: "创建并选中",
      asRootCategory: "作为一级分类",
      categoryNamePlaceholder: "输入新分类名称",
      categoryNameError: "请输入分类名称",
      urlError: "请输入有效的 http:// 或 https:// 网址",
      iconUrlError: "请输入有效的 http://、https://、/favicons/... 或本地图标",
      titleError: "请输入站点名称",
    },
    categoryModal: {
      title: "管理导航分类",
      subtitle: "新增本地自定义一级或二级分类（仅保存在当前浏览器，支持导出 JSON 备份迁移）。",
      addSectionTitle: "新增分类",
      parentCategory: "所属层级",
      asRootCategory: "作为一级分类",
      categoryName: "分类名称",
      categoryNamePlaceholder: "例如：AI 工具 / 影音资源",
      categoryDesc: "简短说明（可选）",
      categoryDescPlaceholder: "一句话介绍这个分类",
      categoryIcon: "分类图标",
      addButton: "创建分类",
      categoryCreated: "已创建分类「{name}」",
      categoryNameError: "请输入分类名称",
      customCategoriesList: "我的自定义分类",
      noCustomCategories: "暂无自定义分类，可在上方新增一级或二级分类。",
      rootBadge: "一级分类",
      childOfBadge: "隶属于 {parent}",
      bookmarkCount: "{count} 个书签",
      deleteCategory: "删除分类",
      deleteCategoryTitle: "删除自定义分类",
      deleteCategoryConfirm: "确定要删除「{name}」吗？若该分类或其子分类下有书签，将自动安全迁移至其他分类，不会丢失。",
      iconLabels: {
        folder: "文件夹",
        code: "代码",
        wrench: "工具",
        palette: "设计",
        compass: "探索",
        bookmark: "书签",
        globe: "网页",
        sparkles: "灵感",
        book: "文档",
        terminal: "终端",
        briefcase: "工作",
        star: "精选",
      },
    },
    migrationModal: {
      title: "数据备份与数据库迁移",
      subtitle: "当前为 Schema v1 静态混合模式。导出 JSON 既可跨设备备份，也是未来迁移至数据库（Prisma / Drizzle / Supabase）的标准数据源。",
      exportTitle: "导出完整数据集 (JSON)",
      exportDesc: "包含公开书签、你在本机新增的私人书签、置顶状态与个人偏好设置。",
      exportButton: "下载 JSON 备份",
      importTitle: "导入 / 恢复数据集",
      importDesc: "自动通过 Zod 校验并运行版本迁移管道（支持 v0 -> v1 自动升级）。",
      importButton: "选择 JSON 文件导入",
      resetTitle: "重置本机覆盖层",
      resetDesc: "清除当前浏览器中保存的私人书签、隐藏项与偏好，恢复为公开静态默认状态。",
      resetButton: "重置本地数据",
      resetConfirm: "确定要清除本机所有私人书签与自定义设置吗？建议先导出备份。",
      importSuccess: "导入成功：已合并 {items} 个书签、{categories} 个分类。",
      importFailed: "导入失败：{error}",
      resetSuccess: "已重置为公开静态默认状态。",
    },
  },
  en: {
    app: {
      name: "PuddingNav",
      tagline: "Public Navigation & Personal Browser Start Page",
      staticModeBadge: "Static + Local Private Layer",
      footerNote: "PuddingNav · Pure Static Export with Schema v1 Migration Layer",
    },
    greetings: {
      morning: "Good morning, ready to start the day",
      afternoon: "Good afternoon, stay in the flow",
      evening: "Good evening, explore something new",
    },
    actions: {
      addBookmark: "Add Private Link",
      manageCategories: "Manage Categories",
      dataMigration: "Data & Migration",
      language: "Switch Language",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      collapseSidebar: "Collapse sidebar",
      expandSidebar: "Expand sidebar",
      expandSubcategories: "Expand subcategories",
      collapseSubcategories: "Collapse subcategories",
      navigation: "Navigation",
      accentTheme: "Accent Color",
      appearance: "Appearance",
      viewMode: "View Mode",
      viewCard: "Cards",
      viewIcon: "Icons",
      moreActions: "More actions",
      themeLight: "Light",
      themeDark: "Dark",
      themeSystem: "System",
      settings: "Settings",
      backToTop: "Back to top",
      githubRepo: "GitHub Repository",
      pin: "Pin",
      unpin: "Unpin",
      editItem: "Edit",
      hideItem: "Hide bookmark",
      restoreItem: "Restore bookmark",
      permanentDelete: "Delete permanently",
      deleteLocal: "Delete local link",
      hidePublic: "Hide in this browser",
      cancel: "Cancel",
      save: "Save",
      confirm: "Confirm",
      close: "Close",
    },
    search: {
      placeholder: "Search the web (press / to focus)",
      localPlaceholder: "Search bookmarks by name, description, URL, or tags (press /)",
      submit: "Search",
      localEngine: "Local",
      searchEngine: "Search Engine",
      matchCount: "{count} found",
      filterHint: "Live filtering bookmarks",
      clear: "Clear",
    },
    filters: {
      all: "All",
      pinnedOnly: "Pinned",
      privateOnly: "Local Private",
      hiddenOnly: "Hidden",
      publicBadge: "Public",
      privateBadge: "Local",
      emptyTitle: "No matching bookmarks",
      emptyDesc: "Try switching categories, clearing your search query, or adding a private link from Settings.",
      pinnedSection: "Pinned Quick Access",
      allSection: "All Bookmarks",
      hiddenSection: "Hidden Bookmarks",
      hiddenDesc: "Hidden bookmarks are kept out of your main view. Restore them anytime or delete permanently.",
      hiddenEmptyTitle: "No hidden bookmarks",
      hiddenEmptyDesc: "Click the hide icon on any bookmark card to move it here before permanent deletion.",
      permanentDeleteTitle: "Delete Bookmark Permanently",
      permanentDeleteConfirm: "Are you sure you want to permanently delete \"{title}\"? This action cannot be undone.",
      permanentDeletePublicNote: " (Built-in public links stay permanently hidden in this browser unless you reset local data.)",
    },
    accents: {
      red: "Red",
      orange: "Orange",
      amber: "Amber",
      yellow: "Yellow",
      lime: "Lime",
      green: "Green",
      emerald: "Emerald",
      teal: "Teal",
      cyan: "Cyan",
      sky: "Sky",
      blue: "Blue",
      indigo: "Indigo",
      violet: "Violet",
      purple: "Purple",
      fuchsia: "Fuchsia",
      pink: "Pink",
      rose: "Rose",
      zinc: "Zinc",
    },
    addModal: {
      title: "Add Private Link (Browser Local Only)",
      subtitle: "Stored in localStorage—invisible to public visitors, and ready to export when migrating to a database.",
      editTitle: "Edit Bookmark",
      editPrivateSubtitle: "Changes are saved in this browser and can be exported anytime.",
      editPublicSubtitle: "Edits to built-in public bookmarks are saved locally in this browser and preserved in JSON backups.",
      saveChanges: "Save Changes",
      fieldTitle: "Site Title",
      fieldTitlePlaceholder: "e.g. Internal Wiki / Personal Notes",
      fieldUrl: "URL",
      fieldUrlPlaceholder: "https://example.com",
      fieldCategory: "Category",
      fieldDesc: "Description (optional)",
      fieldDescPlaceholder: "Short note about this site",
      fieldTags: "Tags (comma-separated, optional)",
      fieldTagsPlaceholder: "e.g. work, daily",
      fieldIconUrl: "Custom Icon URL (optional)",
      fieldIconUrlPlaceholder: "Leave blank to auto-fetch, or https://.../icon.png",
      uploadIcon: "Upload",
      localIconReady: "Local icon ready ({size} KB)",
      clearIcon: "Clear local icon",
      iconUploadError: "Failed to process icon. Please choose another image file.",
      fieldPinned: "Pin to Quick Access",
      quickNewCategory: "New Category",
      createAndSelect: "Create & Select",
      asRootCategory: "As top-level category",
      categoryNamePlaceholder: "Enter category name",
      categoryNameError: "Please enter a category name",
      urlError: "Please enter a valid http:// or https:// URL",
      iconUrlError: "Please enter a valid http(s)://, /favicons/..., or local icon",
      titleError: "Please enter a title",
    },
    categoryModal: {
      title: "Manage Categories",
      subtitle: "Add custom local top-level or sub-categories stored in this browser (included in JSON backups).",
      addSectionTitle: "New Category",
      parentCategory: "Hierarchy Level",
      asRootCategory: "As top-level category",
      categoryName: "Category Name",
      categoryNamePlaceholder: "e.g. AI Tools / Media",
      categoryDesc: "Description (optional)",
      categoryDescPlaceholder: "Short note about this category",
      categoryIcon: "Category Icon",
      addButton: "Create Category",
      categoryCreated: "Created category \"{name}\"",
      categoryNameError: "Please enter a category name",
      customCategoriesList: "My Custom Categories",
      noCustomCategories: "No custom categories yet. Create a top-level or sub-category above.",
      rootBadge: "Top-level",
      childOfBadge: "Under {parent}",
      bookmarkCount: "{count} links",
      deleteCategory: "Delete category",
      deleteCategoryTitle: "Delete Custom Category",
      deleteCategoryConfirm: "Delete \"{name}\"? Any bookmarks under it or its subcategories will be safely moved to another category so nothing is lost.",
      iconLabels: {
        folder: "Folder",
        code: "Code",
        wrench: "Tools",
        palette: "Design",
        compass: "Explore",
        bookmark: "Bookmark",
        globe: "Web",
        sparkles: "AI & Ideas",
        book: "Docs",
        terminal: "Terminal",
        briefcase: "Work",
        star: "Favorites",
      },
    },
    migrationModal: {
      title: "Data Backup & DB Migration",
      subtitle: "Running in Schema v1 Static Hybrid mode. Exported JSON works for cross-browser backup and as a clean seed source for a future database (Prisma / Drizzle / Supabase).",
      exportTitle: "Export Full Dataset (JSON)",
      exportDesc: "Includes public links, your local private links, pin states, and preferences.",
      exportButton: "Download JSON Backup",
      importTitle: "Import / Restore Dataset",
      importDesc: "Validated with Zod and automatically upgraded via the schema migration pipeline.",
      importButton: "Choose JSON File",
      resetTitle: "Reset Local Overlay",
      resetDesc: "Clear local private bookmarks, hidden public items, and preferences on this browser.",
      resetButton: "Reset Local Data",
      resetConfirm: "Reset all local private bookmarks and preferences? Export a backup first if needed.",
      importSuccess: "Imported successfully: merged {items} links and {categories} categories.",
      importFailed: "Import failed: {error}",
      resetSuccess: "Local data reset to public static defaults.",
    },
  },
  ja: {
    app: {
      name: "PuddingNav",
      tagline: "公開ナビゲーション＆個人用ブラウザスタートページ",
      staticModeBadge: "静的 + ローカルプライベート層",
      footerNote: "PuddingNav · 純粋な静的エクスポート（Schema v1 データ移行レイヤー対応）",
    },
    greetings: {
      morning: "おはようございます。今日も良いスタートを",
      afternoon: "こんにちは。集中とリズムを保ちましょう",
      evening: "こんばんは。新しいインスピレーションを探してみましょう",
    },
    actions: {
      addBookmark: "プライベートリンクを追加",
      manageCategories: "カテゴリ管理",
      dataMigration: "データと移行",
      language: "言語を切り替え",
      openMenu: "メニューを開く",
      closeMenu: "メニューを閉じる",
      collapseSidebar: "サイドバーを閉じる",
      expandSidebar: "サイドバーを開く",
      expandSubcategories: "サブカテゴリを開く",
      collapseSubcategories: "サブカテゴリを閉じる",
      navigation: "ナビゲーション",
      accentTheme: "アクセントカラー",
      appearance: "外観",
      viewMode: "表示モード",
      viewCard: "カード",
      viewIcon: "アイコン",
      moreActions: "その他の操作",
      themeLight: "ライト",
      themeDark: "ダーク",
      themeSystem: "システム",
      settings: "設定",
      backToTop: "トップへ戻る",
      githubRepo: "GitHub リポジトリ",
      pin: "ピン留め",
      unpin: "ピン留め解除",
      editItem: "編集",
      hideItem: "ブックマークを非表示",
      restoreItem: "表示を復元",
      permanentDelete: "完全に削除",
      deleteLocal: "ローカルリンクを削除",
      hidePublic: "このブラウザで非表示",
      cancel: "キャンセル",
      save: "保存",
      confirm: "確認",
      close: "閉じる",
    },
    search: {
      placeholder: "Web を検索（/ キーでフォーカス）",
      localPlaceholder: "ブックマークを名前・説明・URL・タグで検索（/ キー）",
      submit: "検索",
      localEngine: "サイト内",
      searchEngine: "検索エンジン",
      matchCount: "{count} 件",
      filterHint: "下のブックマークも同時に絞り込み",
      clear: "クリア",
    },
    filters: {
      all: "すべて",
      pinnedOnly: "ピン留めのみ",
      privateOnly: "ローカルのみ",
      hiddenOnly: "非表示",
      publicBadge: "公開",
      privateBadge: "ローカル",
      emptyTitle: "一致するブックマークが見つかりません",
      emptyDesc: "カテゴリを切り替えるか、検索キーワードをクリア、または右下の設定ボタンからプライベートリンクを追加してみてください。",
      pinnedSection: "ピン留め済み",
      allSection: "すべてのブックマーク",
      hiddenSection: "非表示のブックマーク",
      hiddenDesc: "非表示にしたブックマークはメイン画面から除外されます。いつでも復元または完全に削除できます。",
      hiddenEmptyTitle: "非表示のブックマークはありません",
      hiddenEmptyDesc: "カード右上の非表示アイコンをクリックすると、削除前の確認用としてここに移動します。",
      permanentDeleteTitle: "ブックマークを完全に削除",
      permanentDeleteConfirm: "「{title}」を完全に削除してもよろしいですか？この操作は取り消せません。",
      permanentDeletePublicNote: "（公開リンクはこのブラウザで永久に非表示になります。元に戻すにはローカルデータをリセットしてください。）",
    },
    accents: {
      red: "レッド",
      orange: "オレンジ",
      amber: "アンバー",
      yellow: "イエロー",
      lime: "ライム",
      green: "グリーン",
      emerald: "エメラルド",
      teal: "ティール",
      cyan: "シアン",
      sky: "スカイ",
      blue: "ブルー",
      indigo: "インディゴ",
      violet: "バイオレット",
      purple: "パープル",
      fuchsia: "フューシャ",
      pink: "ピンク",
      rose: "ローズ",
      zinc: "ジンク",
    },
    addModal: {
      title: "プライベートリンクを追加（このブラウザのみ保存）",
      subtitle: "localStorage に保存され、公開訪問者には表示されません。将来のデータベース移行時にもそのままエクスポートできます。",
      editTitle: "ブックマークを編集",
      editPrivateSubtitle: "変更はこのブラウザに保存され、いつでも JSON バックアップとしてエクスポートできます。",
      editPublicSubtitle: "公開ブックマークへの変更はこのブラウザのローカル層に保存され、JSON バックアップにも含まれます。",
      saveChanges: "変更を保存",
      fieldTitle: "サイト名",
      fieldTitlePlaceholder: "例：社内ポータル / 個人メモ",
      fieldUrl: "URL",
      fieldUrlPlaceholder: "https://example.com",
      fieldCategory: "カテゴリ",
      fieldDesc: "メモ・説明（任意）",
      fieldDescPlaceholder: "このサイトの用途をひとことで",
      fieldTags: "タグ（カンマ区切り・任意）",
      fieldTagsPlaceholder: "例：仕事, 毎日",
      fieldIconUrl: "カスタムアイコン URL（任意）",
      fieldIconUrlPlaceholder: "空欄で自動取得、または https://.../icon.png",
      uploadIcon: "アップロード",
      localIconReady: "ローカルアイコン設定済み ({size} KB)",
      clearIcon: "ローカルアイコンをクリア",
      iconUploadError: "アイコンの処理に失敗しました。別の画像をお試しください。",
      fieldPinned: "ピン留め済みに追加",
      quickNewCategory: "新規カテゴリ",
      createAndSelect: "作成して選択",
      asRootCategory: "第1階層カテゴリとして作成",
      categoryNamePlaceholder: "カテゴリ名を入力",
      categoryNameError: "カテゴリ名を入力してください",
      urlError: "有効な http:// または https:// の URL を入力してください",
      iconUrlError: "有効な http(s)://、/favicons/... またはローカルアイコンを指定してください",
      titleError: "サイト名を入力してください",
    },
    categoryModal: {
      title: "カテゴリ管理",
      subtitle: "このブラウザ専用の第1・第2階層カテゴリを追加・管理できます（JSON バックアップ対応）。",
      addSectionTitle: "カテゴリを追加",
      parentCategory: "階層",
      asRootCategory: "第1階層カテゴリとして作成",
      categoryName: "カテゴリ名",
      categoryNamePlaceholder: "例：AI ツール / メディア",
      categoryDesc: "説明（任意）",
      categoryDescPlaceholder: "このカテゴリの簡単な説明",
      categoryIcon: "アイコン",
      addButton: "カテゴリを作成",
      categoryCreated: "カテゴリ「{name}」を作成しました",
      categoryNameError: "カテゴリ名を入力してください",
      customCategoriesList: "カスタムカテゴリ一覧",
      noCustomCategories: "カスタムカテゴリはまだありません。上のフォームから作成できます。",
      rootBadge: "第1階層",
      childOfBadge: "{parent} の配下",
      bookmarkCount: "{count} 件",
      deleteCategory: "カテゴリを削除",
      deleteCategoryTitle: "カスタムカテゴリを削除",
      deleteCategoryConfirm: "「{name}」を削除しますか？配下のブックマークは他のカテゴリへ安全に移動され、失われることはありません。",
      iconLabels: {
        folder: "フォルダ",
        code: "コード",
        wrench: "ツール",
        palette: "デザイン",
        compass: "探索",
        bookmark: "ブックマーク",
        globe: "Web",
        sparkles: "AI・アイデア",
        book: "ドキュメント",
        terminal: "ターミナル",
        briefcase: "仕事",
        star: "お気に入り",
      },
    },
    migrationModal: {
      title: "データバックアップ＆DB移行",
      subtitle: "現在 Schema v1 の静的ハイブリッドモードで動作しています。エクスポートした JSON は別ブラウザへのバックアップや、将来のデータベース（Prisma / Drizzle / Supabase）への移行用シードデータとして利用できます。",
      exportTitle: "データセット全体をエクスポート (JSON)",
      exportDesc: "公開リンク、このブラウザで追加したプライベートリンク、ピン留め状態、個人設定が含まれます。",
      exportButton: "JSON バックアップをダウンロード",
      importTitle: "データセットをインポート / 復元",
      importDesc: "Zod で自動検証し、スキーマ移行パイプライン（v0 → v1 自動アップグレード対応）を実行します。",
      importButton: "JSON ファイルを選択",
      resetTitle: "ローカルデータをリセット",
      resetDesc: "このブラウザに保存されたプライベートリンク、非表示設定、個人設定を消去し、公開時の初期状態に戻します。",
      resetButton: "ローカルデータをリセット",
      resetConfirm: "このブラウザのすべてのプライベートリンクと設定をリセットしますか？必要に応じて先にバックアップをエクスポートしてください。",
      importSuccess: "インポート完了：{items} 件のリンクと {categories} 件のカテゴリを統合しました。",
      importFailed: "インポート失敗：{error}",
      resetSuccess: "ローカルデータを公開時の初期状態にリセットしました。",
    },
  },
};

export function resolveLocalizedText(
  value: LocalizedText | undefined,
  locale: Locale
): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  const localized = value[locale];
  if (localized) return localized;
  return value["zh-CN"] ?? value.en;
}
