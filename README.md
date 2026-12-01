# PuddingNav

**简体中文** | [English](./README.en.md)

> 在线预览：[https://nav.coffeepudding.top/](https://nav.coffeepudding.top/)

一个简洁、轻量的静态网址导航与个人浏览器起始页，基于 **Next.js 16（静态导出）**、**React 19** 与 **Tailwind CSS v4** 构建。

既可以作为公开导航站直接托管，也可以当作个人浏览器起始页使用——公开内容由静态配置文件提供，个人的私人书签、隐藏项、排序与偏好均保存在本地浏览器 `localStorage` 中，互不干扰。

## 界面预览

| 浅色模式 | 深色模式 |
| --- | --- |
| ![PuddingNav 浅色模式](./docs/preview-light.png) | ![PuddingNav 深色模式](./docs/preview-dark.png) |

## 主要功能

- **公开导航 + 本地私有层**：默认展示仓库中的公开书签；你也可以在浏览器中添加私人书签、自定义分类、置顶常用站点、隐藏不常用条目，仅保存在当前浏览器。
- **拖拽排序与灵活视图**：支持侧边栏分类拖拽排序与主区书签拖拽排序（置顶区独立排序，普通分类支持跨分类拖拽）；一级分类支持「全部 / 分类展示」及「卡片 / 图标」视图切换。
- **快捷搜索**：支持站内多语言分词实时检索，或一键切换 Google / Bing / DuckDuckGo / GitHub / Bilibili；桌面端按 `/` 快速聚焦搜索框，按 `Esc` 清空。
- **多语言与多主题**：内置简体中文 / English / 日本語界面切换，书签与分类标题/简介支持多语言编辑；提供浅色 / 深色 / 跟随系统模式与 18 套主题强调色。
- **数据备份与恢复**：支持一键导出 / 导入标准 JSON 备份文件，方便跨设备同步或自托管二次定制。
- **本地图标与静态 SEO**：内置高分辨率 Favicon 批量同步脚本，构建时自动生成 `sitemap.xml`、`robots.txt`、`manifest.webmanifest`、社交分享图与 JSON-LD 结构化数据。

## 快速开始

### 环境要求

- Node.js 20+
- npm（或其他兼容包管理器）

### 本地运行

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发服务器
npm run dev
```

启动后访问 `http://localhost:3000`。

### 自定义为你的导航站

1. **修改站点信息**：编辑 `src/lib/config.ts`，将仓库地址与默认站点信息改为你自己的配置。
2. **自定义默认书签**：编辑 `src/data/nav-seed.json`（或先在网页界面中整理好分类与书签，点击右下角「设置 → 数据与迁移 → 下载 JSON 备份」导出后替换该文件）。
3. **下载站点图标到本地**：运行图标同步脚本，将 `nav-seed.json` 中收录站点的清晰图标下载到 `public/favicons/`：

```bash
npm run sync:favicons
```

4. **替换网站 Logo（可选）**：替换 `public/logo/` 及 `src/app/` 中的 `favicon.ico`、`icon1.png`、`icon2.png`、`apple-icon.png`。

### 构建与静态部署

项目默认启用纯静态导出（`output: "export"`），执行以下命令会在根目录生成纯静态产物目录 `out/`：

```bash
# 类型与代码规范检查（可选）
npm run lint

# 生成静态构建产物 out/
npm run build
```

你可以直接将 `out/` 部署到 **Cloudflare Pages**、**Vercel**、**Netlify** 或任意静态文件服务器。部署时建议配置环境变量指定你的正式访问域名（用于生成正确的 Canonical、Sitemap 与分享卡片链接）：

```env
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

## 项目文件结构

```text
.
├── .github/workflows/              # GitHub Actions（CI 检查与 master 合并自动同步部署到 VPS）
├── next.config.ts                  # Next.js 配置（启用纯静态导出 output: "export"）
├── package.json                    # 依赖与脚本命令（dev / build / lint / sync:favicons）
├── docs/                           # README 使用的浅色与深色界面预览截图
├── scripts/
│   └── sync-favicons.mjs           # 批量抓取收录站点高清图标并清理失效图标的脚本
├── public/
│   ├── favicons/                   # 本地缓存的收录站点图标
│   └── logo/                       # 网站多尺寸 Logo 资源（供侧边栏、PWA 与分享图使用）
└── src/
    ├── app/
    │   ├── layout.tsx              # 根布局、全局 SEO Metadata 与防闪烁主题脚本
    │   ├── page.tsx                # 首页入口（校验种子数据并注入 JSON-LD）
    │   ├── globals.css             # Tailwind v4 样式、深浅色变量与 18 套主题色
    │   ├── favicon.ico / icon*.png / apple-icon.png  # 浏览器与移动端应用图标
    │   ├── robots.ts / sitemap.ts  # 静态生成的 robots.txt 与 sitemap.xml
    │   ├── manifest.ts             # PWA Web App Manifest 配置
    │   └── opengraph-image.tsx / twitter-image.tsx   # 静态生成的社交分享封面图
    ├── data/
    │   └── nav-seed.json           # 公开默认的分类、书签与偏好设置数据
    ├── hooks/
    │   ├── useNavStore.ts          # 导航数据读写与本地覆盖层状态管理 Hook
    │   └── useFlipLayout.ts        # 拖拽排序时的 FLIP 平滑位移动画 Hook
    ├── lib/
    │   ├── config.ts               # 站点 URL、SEO 文本与仓库地址配置
    │   ├── icons.tsx               # 分类图标名称到 Lucide 图标的映射
    │   ├── seo/og.tsx              # 社交分享卡片封面渲染工具
    │   ├── data/
    │   │   ├── schema.ts           # Zod 数据结构校验与类型定义
    │   │   ├── repository.ts       # 静态数据与 localStorage 覆盖层合并仓储
    │   │   ├── migration.ts        # JSON 备份导入导出与版本校验管道
    │   │   └── category-tree.ts    # 两级分类树构建工具
    │   └── i18n/
    │       ├── context.tsx         # 多语言 React Context 与本地存储同步
    │       ├── types.ts            # 语言类型定义与多语言文本解析器
    │       ├── dictionaries.ts     # 多语言词典聚合入口
    │       └── locales/            # 按语种拆分的界面词典（zh-CN.ts / en.ts / ja.ts）
    └── components/
        ├── providers/AppProviders.tsx      # 主题、多语言与 Tooltip 全局 Provider
        ├── layout/                         # 侧边栏（Sidebar）、悬浮设置栏与语言切换
        ├── common/                         # 站点图标回退组件与多语言输入框
        ├── startpage/                      # 搜索框、书签卡片、主工作台与各类管理弹窗
        └── ui/                             # 基于 Radix UI 封装的基础交互组件
```

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源，你可以自由使用、修改、分发或用于个人与商业项目。
