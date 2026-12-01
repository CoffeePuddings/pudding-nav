import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
} as const;

let cachedLogoDataUri: string | null = null;

/**
 * 读取本地高分辨率站点 Logo（256×256 PNG）并编码为 Data URI，供静态构建期生成分享封面图复用。
 */
function getLogoDataUri(): string {
  if (!cachedLogoDataUri) {
    const logoPath = path.join(process.cwd(), "public", "logo", "logo-256.png");
    const buffer = readFileSync(logoPath);
    cachedLogoDataUri = `data:image/png;base64,${buffer.toString("base64")}`;
  }
  return cachedLogoDataUri;
}

/**
 * 生成 1200×630 的社交分享（Open Graph / Twitter Card）封面图响应。
 */
export function createSocialImageResponse() {
  const logoSrc = getLogoDataUri();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #f8fafc 0%, #e0f2fe 55%, #f0f9ff 100%)",
          color: "#0f172a",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoSrc}
              width={88}
              height={88}
              alt="PuddingNav"
              style={{ objectFit: "contain" }}
            />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: 42,
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  color: "#0f172a",
                }}
              >
                PuddingNav
              </span>
              <span style={{ fontSize: 20, color: "#0284c7", fontWeight: 600 }}>
                Coffee Pudding&apos;s Curated Navigation
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              borderRadius: 9999,
              padding: "10px 20px",
              background: "rgba(14, 165, 233, 0.14)",
              color: "#0369a1",
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            Personal Start Page
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 18,
            maxWidth: 920,
          }}
        >
          <div
            style={{
              fontSize: 54,
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: "-0.03em",
              color: "#0f172a",
            }}
          >
            Personal Curated Navigation &amp; Browser Start Page
          </div>
          <div style={{ fontSize: 26, lineHeight: 1.4, color: "#475569" }}>
            Handpicked bookmarks across Frontend, AI, ACG &amp; Games, Cloud
            Servers, and Daily tools — crafted by Coffee Pudding.
          </div>
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          {["Dev & AI", "ACG & Games", "Cloud & Tools", "zh-CN / EN / JA"].map(
            (chip) => (
              <div
                key={chip}
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 18px",
                  borderRadius: 14,
                  background: "#ffffff",
                  border: "1px solid rgba(14, 165, 233, 0.25)",
                  color: "#1e293b",
                  fontSize: 19,
                  fontWeight: 600,
                }}
              >
                {chip}
              </div>
            )
          )}
        </div>
      </div>
    ),
    { ...OG_IMAGE_SIZE }
  );
}
