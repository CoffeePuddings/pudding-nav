import type { MetadataRoute } from "next";
import { SEO_CONFIG } from "@/lib/config";

export const dynamic = "force-static";

/**
 * 生成 PWA Web App Manifest（`manifest.webmanifest`），声明应用名称、主题色与图标资源。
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
        src: "./icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "./apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
