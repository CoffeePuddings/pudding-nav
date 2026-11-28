import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * 当前阶段启用纯静态导出：运行 `npm run build` 会生成 `out/` 目录，
   * 可直接部署到 GitHub Pages、Cloudflare Pages、Vercel 或任意静态服务器。
   *
   * 未来升级到数据库版本（Prisma / Drizzle / Supabase + Route Handlers）时：
   * 1. 移除 `output: "export"` 与 `images.unoptimized`
   * 2. 可按需重新开启 Next.js 16 的 `cacheComponents: true` 与 `partialPrefetching: true`
   * 3. 用 `ApiNavRepository` 替换 `StaticHybridNavRepository`
   */
  output: "export",
  images: {
    unoptimized: true,
  },
  experimental: {
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
