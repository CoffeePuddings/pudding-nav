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
  defaultTitle: "PuddingNav — Coffee Pudding 的个人精选导航站",
  titleTemplate: "%s | PuddingNav",
  description:
    "Coffee Pudding 的个人精选导航与浏览器起始页，收录前端开发、AI 工具、ACG 番剧与游戏百科、云服务器及日常常用站点，支持多语言、深色模式与本地私人书签。",
  keywords: [
    "PuddingNav",
    "Coffee Pudding",
    "个人导航站",
    "精选导航",
    "浏览器起始页",
    "开发导航",
    "AI 工具导航",
    "ACG 导航",
    "番剧与游戏",
    "Start Page",
  ],
  authorName: "Coffee Pudding",
} as const;
