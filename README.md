# 🍮 PuddingNav

一个兼具**公开导航页**与**个人浏览器起始页**功能的 Next.js 项目。当前阶段采用纯静态导出（`output: 'export'`），内置完整 SEO 元数据与本地化图标同步脚本，并设计了面向未来数据库版本的**数据层抽象与版本化迁移管道**。

## 核心特性

- **纯静态导出 + 个人私有覆盖层**：
  - 公开数据保存在 `src/data/nav-seed.json`，站点图标本地化保存在 `public/favicons/`，构建后生成纯静态 `out/` 目录，可零成本部署到 GitHub Pages / Cloudflare Pages / Vercel。
  - 个人使用作为浏览器起始页时，可在右下角设置面板或侧边栏中添加**本地私人书签**、自定义分类、置顶常用站点、隐藏/恢复公开项、开启拖拽排序模式，全部覆盖层保存在当前浏览器的 `localStorage` 中，**不会泄露到公开仓库**。
- **拖拽排序与视图模式**：
  - 支持侧边栏分类排序与书签卡片/图标排序，配合 FLIP 位移动画。
  - 一级分类支持「全部 / 分类展示」切换与独立「卡片 / 图标」视图切换，置顶区拥有独立 `pinnedOrder` 排序。
- **面向未来数据库版本的迁移设计**：
  - **Zod Schema + `schemaVersion`**：所有数据结构（分类、书签、偏好、可见性 `public | private`、时间戳）均在 `src/lib/data/schema.ts` 严格建模。
  - **版本迁移管道**：`src/lib/data/migration.ts` 支持跨版本自动升级（如 `v0 -> v1 -> v2`）与标准化 JSON 导入/导出。
  - **异步 Repository 抽象层**：`src/lib/data/repository.ts` 统一定义为 `Promise` 接口，未来切换到 PostgreSQL / SQLite / Supabase（搭配 Prisma 或 Drizzle）时，只需实现 `ApiNavRepository`，上层 Hooks 与 UI 组件几乎无需改动。
- **多语言（简体中文 / English / 日本語）**：词典按语言拆分于 `src/lib/i18n/locales/`，配合轻量 React Context + `useSyncExternalStore`，兼容纯静态导出且支持多标签页同步；书签与分类标题/简介支持多语言编辑。
- **深色模式与 18 套主题色**：`next-themes` + Tailwind CSS v4 `@custom-variant dark` + `[data-accent]` 令牌。
- **完整静态 SEO**：内置 Open Graph / Twitter 分享图生成、`sitemap.xml`、`robots.txt`、`manifest.webmanifest`、PWA/SVG 品牌图标与 JSON-LD 结构化数据。

## 快速开始

```bash
# 本地开发
npm run dev

# 同步/更新 nav-seed.json 收录站点的高分辨率图标到 public/favicons/
npm run sync:favicons

# 静态导出构建（生成 out/ 目录）
npm run build

# 代码规范检查
npm run lint
```

## 项目目录说明

```text
src/
├── app/
│   ├── globals.css                 # Tailwind v4 + 深色模式变量与 18 套主题色
│   ├── layout.tsx                  # RootLayout（Metadata + 视口配置 + AppProviders）
│   ├── page.tsx                    # 首页入口（校验 nav-seed.json + JSON-LD + 渲染起始页）
│   ├── robots.ts / sitemap.ts      # 静态 SEO 爬虫与站点地图路由
│   ├── manifest.ts                 # PWA Web App Manifest
│   └── icon.svg / opengraph-image.tsx / twitter-image.tsx
├── data/
│   └── nav-seed.json               # 公开静态导航数据（Schema v1）
├── lib/
│   ├── config.ts                   # 站点 URL / SEO 与 GitHub 仓库配置
│   ├── data/
│   │   ├── schema.ts               # Zod 数据模型与 TypeScript 类型定义
│   │   ├── migration.ts            # 版本迁移管道与 JSON 序列化
│   │   └── repository.ts           # NavRepository 异步接口 + 静态混合实现
│   └── i18n/
│       ├── types.ts                # i18n 类型与 LocalizedText 解析器
│       ├── dictionaries.ts         # 多语言词典聚合入口
│       ├── locales/                # 按语言拆分的词典（zh-CN.ts / en.ts / ja.ts）
│       └── context.tsx             # I18nProvider 与 useI18n Hook
├── hooks/
│   ├── useNavStore.ts              # 导航状态管理 Hook
│   └── useFlipLayout.ts            # FLIP 拖拽排序位移动画 Hook
└── components/
    ├── providers/AppProviders.tsx  # ThemeProvider + I18nProvider + TooltipProvider
    ├── layout/                     # Sidebar / FloatingActionDock / LanguageMenu
    ├── common/                     # SiteFavicon / LocalizedTextInput
    └── startpage/                  # 搜索框、书签卡片、弹窗与主工作台
```

## 未来升级数据库版本的迁移路线

当你准备引入数据库（如 SQLite / PostgreSQL + Drizzle / Prisma，或 Supabase）时：

1. 在右下角 **「设置」 -> 「数据与迁移」 -> 「下载 JSON 备份」**，导出包含公开与私人书签的标准 Schema v1 文件。
2. 修改 `next.config.ts`：移除 `output: "export"`，开启完整的 Next.js 服务端能力（Route Handlers / Server Actions）。
3. 参照 `src/lib/data/schema.ts` 建立 `categories`、`nav_items`、`user_preferences` 三张表（字段名已直接对齐数据库常见规范：`id`、`slug`、`sortOrder`、`visibility`、`createdAt`、`updatedAt`）。
4. 编写一个 seed 脚本读取导出的 JSON，通过 `migrateAndValidateDataset()` 校验后批量写入数据库。
5. 新增 `ApiNavRepository implements NavRepository`，在 `src/hooks/useNavStore.ts` 中替换掉 `StaticHybridNavRepository` 即可完成平滑切换。
