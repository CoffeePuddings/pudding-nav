"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ICON_DATA_URL_RE,
  MAX_ICON_DATA_URL_LENGTH,
  STATIC_ICON_PATH_RE,
} from "@/lib/data/schema";
import { cn } from "@/lib/utils";

interface SiteFaviconProps {
  url: string;
  title: string;
  iconUrl?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * 提取站点标题首字符作为图标加载失败或无图标时的首字母占位符。
 */
function getInitial(title: string): string {
  const trimmed = title.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "P";
}

/**
 * 判断图标地址是否为 SVG（部分浏览器对 SVG 的 naturalWidth 处理不同，需单独识别）。
 */
function isSvgSource(src: string): boolean {
  const lower = src.toLowerCase();
  return (
    lower.endsWith(".svg") ||
    lower.includes(".svg?") ||
    lower.startsWith("data:image/svg+xml")
  );
}

/**
 * 校验并规范化自定义图标地址（支持站内 `/favicons/...`、限体积 Data URL 及 `http(s)://`）。
 */
function isValidIconSource(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  if (STATIC_ICON_PATH_RE.test(trimmed)) {
    return trimmed;
  }

  if (
    trimmed.length <= MAX_ICON_DATA_URL_LENGTH &&
    ICON_DATA_URL_RE.test(trimmed)
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * 安全解析书签网址并返回标准化 `URL` 对象，自动兼容缺少协议头的输入。
 */
function parseTargetUrl(rawUrl: string): URL | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * 判断域名是否属于本机或内网私网地址，避免向公网 Favicon 服务泄露内网主机名。
 */
function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }
  if (host.startsWith("10.") || host.startsWith("192.168.")) {
    return true;
  }
  return /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
}

interface FaviconImageProps {
  candidates: string[];
  initial: string;
  size: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-8 w-8 rounded-lg text-xs",
  md: "h-10 w-10 rounded-xl text-sm",
  lg: "h-12 w-12 rounded-2xl text-base",
};

/**
 * 内部图片渲染子组件：按候选链依次尝试加载图标，失败时自动切换下一候选或显示首字母占位。
 */
function FaviconImage({
  candidates,
  initial,
  size,
  className = "",
}: FaviconImageProps) {
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const currentSrc = index < candidates.length ? candidates[index] : null;

  /**
   * 推进至候选图标列表中的下一个回退地址。
   */
  const advanceCandidate = () => {
    setLoaded(false);
    setIndex((prev) => prev + 1);
  };

  // 处理极快本地图标在绑定 onLoad 前已完成加载（img.complete === true）的场景
  useEffect(() => {
    const img = imgRef.current;
    if (!img || !currentSrc || !img.complete) return;

    const svg = isSvgSource(currentSrc);
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (img.naturalWidth > 0 || svg) {
        setLoaded(true);
      } else {
        setLoaded(false);
        setIndex((prev) => prev + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [currentSrc]);

  const containerSizeClass = SIZE_CLASSES[size];

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden font-bold transition-[background-color,color,transform,translate,scale,rotate] duration-200",
        containerSizeClass,
        loaded
          ? "bg-surface-muted/50 text-transparent"
          : "bg-accent-soft text-accent-text",
        className
      )}
    >
      {!loaded && <span aria-hidden="true">{initial}</span>}

      {currentSrc && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={currentSrc}
          alt=""
          draggable={false}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth > 0 || isSvgSource(currentSrc)) {
              setLoaded(true);
            } else {
              advanceCandidate();
            }
          }}
          onError={advanceCandidate}
          className={`h-full w-full object-contain transition-opacity duration-200 ${
            loaded ? "opacity-100" : "pointer-events-none absolute opacity-0"
          }`}
        />
      )}
    </div>
  );
}

/**
 * 书签图标组件（本地优先 + 混合双保险 Favicon 回退链）：
 * - 优先使用站内静态路径（/favicons/...）、本地上传 Data URL 或自定义 http(s) 图标
 * - 公网域名依次回退 favicon.im、Google S2、站点 /favicon.ico
 * - 内网与本机地址跳过公网聚合 API，仅尝试自定义图标与同源 /favicon.ico
 */
export function SiteFavicon({
  url,
  title,
  iconUrl,
  size = "md",
  className,
}: SiteFaviconProps) {
  const candidates = useMemo(() => {
    const customIcon = isValidIconSource(iconUrl);
    const target = parseTargetUrl(url);

    const list: string[] = [];
    if (customIcon) {
      list.push(customIcon);
    }

    if (target) {
      if (isPrivateOrLocalHost(target.hostname)) {
        list.push(`${target.origin}/favicon.ico`);
      } else {
        const encodedHost = encodeURIComponent(target.hostname);
        list.push(
          `https://favicon.im/${encodedHost}?larger=true`,
          `https://www.google.com/s2/favicons?domain=${encodedHost}&sz=64`,
          `${target.origin}/favicon.ico`
        );
      }
    }

    return Array.from(new Set(list));
  }, [url, iconUrl]);

  const initial = getInitial(title);
  const candidatesKey = candidates.join("|");

  return (
    <FaviconImage
      key={candidatesKey}
      candidates={candidates}
      initial={initial}
      size={size}
      className={className}
    />
  );
}
