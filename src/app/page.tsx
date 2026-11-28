import seedJson from "@/data/nav-seed.json";
import { NavDatasetSchema } from "@/lib/data/schema";
import { StartPageClient } from "@/components/startpage/StartPageClient";

/**
 * 首页 Server Component：
 * 在 `next build`（纯静态导出）期间直接校验并打包公开的 nav-seed.json，
 * 首屏 HTML 即可直接呈现全部公开导航内容（利于 SEO 且无白屏）。
 *
 * 未来升级数据库版本时，只需在此处改为从数据库查询公开数据传入即可。
 */
export default function HomePage() {
  const initialSeed = NavDatasetSchema.parse(seedJson);

  return <StartPageClient initialSeed={initialSeed} />;
}
