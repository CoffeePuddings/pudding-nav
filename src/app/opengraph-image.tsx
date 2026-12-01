import {
  createSocialImageResponse,
  OG_IMAGE_SIZE,
} from "@/lib/seo/og";

export const dynamic = "force-static";
export const alt = "PuddingNav — Curated Navigation & Personal Browser Start Page";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

/**
 * 在静态构建阶段生成 Open Graph 社交分享封面图（1200×630 PNG）。
 */
export default function OpenGraphImage() {
  return createSocialImageResponse();
}
