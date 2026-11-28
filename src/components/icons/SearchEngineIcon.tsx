import { Bookmark } from "lucide-react";
import type { SearchEngineId } from "@/lib/data/schema";

interface SearchEngineIconProps {
  engine: SearchEngineId;
  className?: string;
}

/**
 * 搜索引擎内置本地品牌 SVG 图标（0 网络请求，无 emoji）。
 */
export function SearchEngineIcon({
  engine,
  className = "h-4 w-4 shrink-0",
}: SearchEngineIconProps) {
  switch (engine) {
    case "local":
      return <Bookmark className={`${className} text-accent-text`} />;

    case "google":
      return (
        <svg
          viewBox="0 0 24 24"
          className={className}
          aria-hidden="true"
          fill="none"
        >
          <path
            d="M21.8 12.23c0-.71-.06-1.4-.18-2.06H12v3.9h5.49a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.05-4.4 3.05-7.48Z"
            fill="#4285F4"
          />
          <path
            d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
            fill="#34A853"
          />
          <path
            d="M6.3 13.74A6 6 0 0 1 5.99 12c0-.6.11-1.19.31-1.74V7.62H2.89A10 10 0 0 0 2 12c0 1.61.39 3.14 1.07 4.38l3.23-2.64Z"
            fill="#FBBC05"
          />
          <path
            d="M12 6.06c1.5 0 2.84.51 3.9 1.52l2.92-2.92C17.05 3.01 14.74 2 12 2a10 10 0 0 0-9.11 5.62l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2Z"
            fill="#EA4335"
          />
        </svg>
      );

    case "bing":
      return (
        <svg
          viewBox="0 0 24 24"
          className={className}
          aria-hidden="true"
          fill="none"
        >
          <path
            d="M5.5 3.5v14.8l4.4 2.7 8.6-5V11.3l-6.1-2.2 1.9 4.2-4.4 2.5V6.1L5.5 3.5Z"
            fill="#0284C7"
          />
        </svg>
      );

    case "duckduckgo":
      return (
        <svg
          viewBox="0 0 24 24"
          className={className}
          aria-hidden="true"
          fill="none"
        >
          <circle cx="12" cy="12" r="10" fill="#DE5833" />
          <path
            d="M11.6 6.2c-2.3 0-3.8 1.6-3.8 3.9 0 1.2.4 2.2 1.1 3l-.9 4.7h6.6l-.5-3.2c1.8-.3 3.4-1 3.4-2.1 0-.9-1.2-1.4-2.7-1.5.1-.3.2-.6.2-.9 0-2.3-1.4-3.9-3.4-3.9Z"
            fill="#FFFFFF"
          />
          <circle cx="11.1" cy="9.4" r="0.85" fill="#1E293B" />
          <path
            d="M13.3 11.1c1.6.1 3 .4 3 1.1 0 .6-1.4 1.1-3 1.1-.8 0-1.4-.5-1.4-1.1 0-.6.6-1.1 1.4-1.1Z"
            fill="#F59E0B"
          />
        </svg>
      );

    case "github":
      return (
        <svg
          viewBox="0 0 24 24"
          className={className}
          aria-hidden="true"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.48 2 2 6.59 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-1.04-.01-1.89-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.38 9.38 0 0 1 12 6.96c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.81 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.25C22 6.59 17.52 2 12 2Z"
          />
        </svg>
      );

    case "bilibili":
      return (
        <svg
          viewBox="0 0 24 24"
          className={className}
          aria-hidden="true"
          fill="none"
        >
          <path
            d="M7.5 4.2 10 6.7M16.5 4.2 14 6.7"
            stroke="#00A1D6"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <rect
            x="3.5"
            y="6.8"
            width="17"
            height="12.4"
            rx="3.4"
            stroke="#00A1D6"
            strokeWidth="1.8"
          />
          <path
            d="m8.2 11.5 1.6 1M15.8 11.5l-1.6 1"
            stroke="#00A1D6"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M10.4 15.2c.5.5 1.1.7 1.6.7s1.1-.2 1.6-.7"
            stroke="#00A1D6"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
