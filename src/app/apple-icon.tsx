import { APPLE_ICON_SIZE, createAppleIconResponse } from "@/lib/seo/og";

export const dynamic = "force-static";
export const size = APPLE_ICON_SIZE;
export const contentType = "image/png";

export default function AppleIcon() {
  return createAppleIconResponse();
}
