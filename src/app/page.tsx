import seedJson from "@/data/nav-seed.json";
import { SEO_CONFIG, SITE_URL } from "@/lib/config";
import { NavDatasetSchema, type LocalizedText } from "@/lib/data/schema";
import { StartPageClient } from "@/components/startpage/StartPageClient";

/**
 * 为构建期结构化数据（JSON-LD）提取单个展示文案，优先使用简体中文，依次回退英文与日文。
 */
function pickText(text: LocalizedText | undefined): string {
  if (!text) return "";
  if (typeof text === "string") return text;
  return text["zh-CN"] ?? text.en ?? text.ja ?? "";
}

/**
 * 首页 Server Component：
 * 在 `next build`（纯静态导出）期间直接校验并打包公开的 nav-seed.json，
 * 首屏 HTML 即可直接呈现全部公开导航内容与结构化 JSON-LD（利于 SEO 且无白屏）。
 */
export default function HomePage() {
  const initialSeed = NavDatasetSchema.parse(seedJson);
  const publicItems = initialSeed.items.filter(
    (item) => item.visibility === "public"
  );

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SEO_CONFIG.siteName,
        url: `${SITE_URL}/`,
        description: SEO_CONFIG.description,
        inLanguage: ["zh-CN", "en", "ja"],
      },
      {
        "@type": "CollectionPage",
        "@id": `${SITE_URL}/#webpage`,
        url: `${SITE_URL}/`,
        name: SEO_CONFIG.defaultTitle,
        description: SEO_CONFIG.description,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: publicItems.length,
          itemListElement: publicItems.slice(0, 30).map((item, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: pickText(item.title),
            url: item.url,
          })),
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <StartPageClient initialSeed={initialSeed} />
    </>
  );
}
