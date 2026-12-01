import { APPLE_ICON_SIZE, createAppleIconResponse } from "@/lib/seo/og";

export const dynamic = "force-static";
export const size = APPLE_ICON_SIZE;
export const contentType = "image/png";

/**
 * 在静态构建阶段生成 iOS 主屏幕使用的 `apple-icon` PNG 图标（180×180）。
 */
export default function AppleIcon() {
  return createAppleIconResponse();
}
