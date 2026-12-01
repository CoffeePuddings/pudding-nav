import type { Metadata, Viewport } from "next";
import seedJson from "@/data/nav-seed.json";
import { AppProviders } from "@/components/providers/AppProviders";
import { GITHUB_REPO_URL, SEO_CONFIG, SITE_URL } from "@/lib/config";
import { ACCENT_THEMES, type AccentTheme } from "@/lib/data/schema";
import "./globals.css";

const SEED_ACCENT: AccentTheme =
  typeof seedJson.preferences?.accentTheme === "string" &&
  (ACCENT_THEMES as readonly string[]).includes(seedJson.preferences.accentTheme)
    ? (seedJson.preferences.accentTheme as AccentTheme)
    : "sky";

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: {
    default: SEO_CONFIG.defaultTitle,
    template: SEO_CONFIG.titleTemplate,
  },
  description: SEO_CONFIG.description,
  keywords: [...SEO_CONFIG.keywords],
  applicationName: SEO_CONFIG.siteName,
  authors: [{ name: SEO_CONFIG.authorName, url: GITHUB_REPO_URL }],
  creator: SEO_CONFIG.authorName,
  publisher: SEO_CONFIG.authorName,
  category: "productivity",
  referrer: "origin-when-cross-origin",
  alternates: {
    canonical: "./",
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    alternateLocale: ["en_US", "ja_JP"],
    url: "./",
    siteName: SEO_CONFIG.siteName,
    title: SEO_CONFIG.defaultTitle,
    description: SEO_CONFIG.description,
  },
  twitter: {
    card: "summary_large_image",
    title: SEO_CONFIG.defaultTitle,
    description: SEO_CONFIG.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8fa" },
    { media: "(prefers-color-scheme: dark)", color: "#16181c" },
  ],
  width: "device-width",
  initialScale: 1,
};

const ACCENT_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem("puddingnav:overlay:v1");if(!raw)return;var data=JSON.parse(raw);var accent=data&&data.preferences&&data.preferences.accentTheme;if(/^(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|zinc)$/.test(accent)){document.documentElement.dataset.accent=accent;}}catch(e){}})();`;

/**
 * 根布局 Server Component：
 * 负责注入全局 SEO 元数据、视口配置、首屏防闪烁主题色脚本与全局 Provider。
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-CN"
      data-accent={SEED_ACCENT}
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: ACCENT_INIT_SCRIPT }} />
        <noscript>
          <style>{".pudding-hydrate-gate{opacity:1!important}"}</style>
        </noscript>
      </head>
      <body className="min-h-full flex flex-col selection:bg-accent-soft selection:text-accent-text">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
