import type { MetadataRoute } from "next";
import seedJson from "@/data/nav-seed.json";
import { SITE_URL } from "@/lib/config";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified =
    typeof seedJson.exportedAt === "string"
      ? new Date(seedJson.exportedAt)
      : new Date();

  return [
    {
      url: `${SITE_URL}/`,
      lastModified: Number.isNaN(lastModified.getTime())
        ? new Date()
        : lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
