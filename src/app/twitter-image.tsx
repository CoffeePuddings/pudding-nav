import {
  createSocialImageResponse,
  OG_IMAGE_SIZE,
} from "@/lib/seo/og";

export const dynamic = "force-static";
export const alt =
  "PuddingNav — Coffee Pudding's Personal Curated Navigation (Dev · AI · ACG)";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

/**
 * 在静态构建阶段生成 Twitter / X 卡片封面图（1200×630 PNG）。
 */
export default function TwitterImage() {
  return createSocialImageResponse();
}
