import type { MetadataRoute } from "next";
import { SEO_CONFIG } from "@/lib/config";

export const dynamic = "force-static";

/**
 * 生成 PWA Web App Manifest（`manifest.webmanifest`），声明应用名称、主题色与多尺寸图标资源。
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SEO_CONFIG.siteName,
    short_name: SEO_CONFIG.siteName,
    description: SEO_CONFIG.description,
    start_url: "./",
    display: "standalone",
    background_color: "#f7f8fa",
    theme_color: "#0ea5e9",
    icons: [
      {
        src: "./logo/logo-48.png",
        sizes: "48x48",
        type: "image/png",
      },
      {
        src: "./logo/logo-128.png",
        sizes: "128x128",
        type: "image/png",
      },
      {
        src: "./logo/logo-256.png",
        sizes: "256x256",
        type: "image/png",
      },
      {
        src: "./logo/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
