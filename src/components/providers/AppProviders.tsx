"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { I18nProvider } from "@/lib/i18n/context";
import { TooltipProvider } from "@/components/ui/tooltip";

/**
 * 客户端全局 Provider 边界。
 * 在 Next.js App Router 中，RootLayout 默认是 Server Component，
 * 需要把依赖浏览器上下文的 ThemeProvider / I18nProvider / TooltipProvider 封装在这个 Client Component 中。
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <I18nProvider>
        <TooltipProvider delayDuration={160} skipDelayDuration={100}>
          {children}
        </TooltipProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
