/**
 * PuddingNav 站点与仓库配置。
 * 可通过 NEXT_PUBLIC_SITE_URL 环境变量指定部署域名（如 Cloudflare Pages / Vercel / 自定义域名）。
 */
export const GITHUB_REPO_URL = "https://github.com/CoffeePuddings/pudding-nav";

const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.CF_PAGES_URL) ||
  "https://coffeepuddings.github.io/pudding-nav";

export const SITE_URL = rawSiteUrl.replace(/\/+$/, "");

export const SEO_CONFIG = {
  siteName: "PuddingNav",
  defaultTitle: "PuddingNav — 精选公开导航与个人浏览器起始页",
  titleTemplate: "%s | PuddingNav",
  description:
    "PuddingNav 是一个轻量级静态导航站与个人浏览器起始页，收录前端开发、AI 工具、效率资源与日常站点，支持本地私人书签、拖拽排序、多语言（简中 / EN / 日本語）、深色模式与 JSON 备份迁移。",
  keywords: [
    "PuddingNav",
    "网址导航",
    "开发导航",
    "浏览器起始页",
    "AI 工具导航",
    "私人书签",
    "Start Page",
    "Developer Bookmarks",
    "Next.js",
  ],
  authorName: "CoffeePuddings",
} as const;
