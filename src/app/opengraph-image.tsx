import {
  createSocialImageResponse,
  OG_IMAGE_SIZE,
} from "@/lib/seo/og";

export const dynamic = "force-static";
export const alt = "PuddingNav — Curated Navigation & Personal Browser Start Page";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createSocialImageResponse();
}
