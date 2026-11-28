import type { Metadata, Viewport } from "next";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "PuddingNav — 导航与浏览器起始页",
    template: "%s | PuddingNav",
  },
  description:
    "PuddingNav 是一个兼具公开导航与个人浏览器起始页功能的轻量静态导航站，支持多语言、深色模式、响应式布局与未来数据库无痛迁移。",
  keywords: ["PuddingNav", "导航页", "浏览器起始页", "Start Page", "Next.js"],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f4f6" },
    { media: "(prefers-color-scheme: dark)", color: "#121316" },
  ],
  width: "device-width",
  initialScale: 1,
};

const ACCENT_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem("puddingnav:overlay:v1");if(!raw)return;var data=JSON.parse(raw);var accent=data&&data.preferences&&data.preferences.accentTheme;if(/^(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|zinc)$/.test(accent)){document.documentElement.dataset.accent=accent;}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" suppressHydrationWarning className="h-full antialiased">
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
