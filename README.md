# 🍮 PuddingNav

一个兼具**公开导航页**与**个人浏览器起始页**功能的 Next.js 项目。当前阶段采用纯静态导出（`output: 'export'`），同时提前设计了面向未来数据库版本的**数据层抽象与版本化迁移管道**。

## 核心特性

- **纯静态导出 + 个人私有覆盖层**：
  - 公开数据保存在 `src/data/nav-seed.json`，构建后生成纯静态 `out/` 目录，可零成本部署到 GitHub Pages / Cloudflare Pages / Vercel。
  - 个人使用作为浏览器起始页时，可在页面右上角添加**本地私人书签**、置顶常用站点、隐藏不常用公开项、记住搜索引擎偏好——全部保存在当前浏览器的 `localStorage` 中，**不会泄露到公开仓库**。
- **面向未来数据库版本的迁移设计**：
  - **Zod Schema + `schemaVersion`**：所有数据结构（分类、书签、偏好、可见性 `public | private`、时间戳）均在 `src/lib/data/schema.ts` 严格建模。
  - **版本迁移管道**：`src/lib/data/migration.ts` 支持跨版本自动升级（如 `v0 -> v1 -> v2`）与标准化 JSON 导入/导出。
  - **异步 Repository 抽象层**：`src/lib/data/repository.ts` 统一定义为 `Promise` 接口，未来切换到 PostgreSQL / SQLite / Supabase（搭配 Prisma 或 Drizzle）时，只需实现 `ApiNavRepository`，上层 Hooks 与所有 UI 组件几乎无需改动。
- **多语言（中 / EN）**：基于轻量 React Context + `useSyncExternalStore`，完全兼容纯静态导出且支持多标签页同步。
- **深色模式（浅色 / 深色 / 跟随系统）**：`next-themes` + Tailwind CSS v4 `@custom-variant dark`。
- **响应式 + 快捷键**：桌面端按 `/` 快速聚焦搜索框，按 `Esc` 清空；移动端自适应紧凑导航栏与横向滚动分类条。

## 快速开始

```bash
# 本地开发
npm run dev

# 静态导出构建（生成 out/ 目录）
npm run build

# 代码规范检查
npm run lint
```

## 项目目录说明

```text
src/
├── app/
│   ├── globals.css                 # Tailwind v4 + 深色模式变量与自定义主题色
│   ├── layout.tsx                  # RootLayout（服务端组件 + 元信息 + AppProviders）
│   └── page.tsx                    # 首页入口（构建期校验并加载 nav-seed.json）
├── data/
│   └── nav-seed.json               # 公开静态导航数据（Schema v1）
├── lib/
│   ├── data/
│   │   ├── schema.ts               # Zod 数据模型与 TypeScript 类型定义
│   │   ├── migration.ts            # 版本迁移管道与 JSON 序列化
│   │   └── repository.ts           # NavRepository 异步接口 + 静态混合实现
│   └── i18n/
│       ├── dictionaries.ts         # 中英文词典与 LocalizedText 解析器
│       └── context.tsx             # I18nProvider 与 useI18n Hook
├── hooks/
│   └── useNavStore.ts              # 导航状态管理 Hook（类比 Vue 的 Pinia / Composable）
└── components/
    ├── providers/AppProviders.tsx  # ThemeProvider + I18nProvider 客户端边界
    ├── layout/Header.tsx           # 响应式顶部栏
    └── startpage/                  # 搜索框、分类标签、书签卡片、弹窗与主工作台
```

## 未来升级数据库版本的迁移路线

当你准备引入数据库（如 SQLite / PostgreSQL + Drizzle / Prisma，或 Supabase）时：

1. 在页面右上角点击 **「数据与迁移」 -> 「下载 JSON 备份」**，导出包含公开与私人书签的标准 Schema v1 文件。
2. 修改 `next.config.ts`：移除 `output: "export"`，开启完整的 Next.js 服务端能力（Route Handlers / Server Actions）。
3. 参照 `src/lib/data/schema.ts` 建立 `categories`、`nav_items`、`user_preferences` 三张表（字段名已直接对齐数据库常见规范：`id`、`slug`、`sortOrder`、`visibility`、`createdAt`、`updatedAt`）。
4. 编写一个 seed 脚本读取导出的 JSON，通过 `migrateAndValidateDataset()` 校验后批量写入数据库。
5. 新增 `ApiNavRepository implements NavRepository`，在 `src/hooks/useNavStore.ts` 中替换掉 `StaticHybridNavRepository` 即可完成平滑切换。

## 给 Vue 开发者的 React / Next.js 快速对照

| Vue 生态概念 | 本项目中的 React / Next.js 对应实现 | 所在文件 |
| --- | --- | --- |
| `provide` / `inject`、`vue-i18n` | `createContext` + `useContext` (`useI18n`) | `src/lib/i18n/context.tsx` |
| Pinia Store / Composable (`useXxx`) | 自定义 Hook (`useNavStore`) | `src/hooks/useNavStore.ts` |
| `computed` | `useMemo` | `src/components/startpage/StartPageClient.tsx` |
| `ref` (DOM 引用) | `useRef` | `src/components/startpage/SearchBar.tsx` |
| `onMounted` / `onUnmounted` | `useEffect` 返回清理函数 | `src/components/startpage/SearchBar.tsx` |
| 服务端预渲染边界 | Server Component (`page.tsx`) + `"use client"` (`StartPageClient.tsx`) | `src/app/page.tsx` |
