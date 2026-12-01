import { ImageResponse } from "next/og";

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
} as const;

export const APPLE_ICON_SIZE = {
  width: 180,
  height: 180,
} as const;

/**
 * 绘制用于 Apple Icon 与 Open Graph / Twitter 封面图的 PuddingNav 矢量图标。
 */
function PuddingMarkSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <rect width="64" height="64" rx="16" fill="#0ea5e9" />
      <ellipse cx="32" cy="49" rx="20" ry="4.5" fill="#ffffff" fillOpacity="0.92" />
      <path
        d="M17 46C16.3 46 15.8 45.3 16 44.6L21.3 23.5C22.1 20.3 25 18 28.3 18H35.7C39 18 41.9 20.3 42.7 23.5L48 44.6C48.2 45.3 47.7 46 47 46H17Z"
        fill="#fef3c7"
      />
      <path
        d="M21.3 23.5C22.1 20.3 25 18 28.3 18H35.7C39 18 41.9 20.3 42.7 23.5L43.5 26.8C41.8 28.2 39.7 27.9 38.4 26.3C37.1 24.7 35 25.2 33.7 27.1C32.4 29 30.2 28.7 29.1 26.5C28 24.3 25.8 24.5 24.4 26.4C23.1 28.1 21.5 27.8 20.5 26.6L21.3 23.5Z"
        fill="#78350f"
      />
      <circle cx="27" cy="36" r="2.1" fill="#78350f" />
      <circle cx="37" cy="36" r="2.1" fill="#78350f" />
    </svg>
  );
}

/**
 * 生成 180×180 的 iOS Apple Touch Icon PNG 响应。
 */
export function createAppleIconResponse() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "transparent",
        }}
      >
        <PuddingMarkSvg size={180} />
      </div>
    ),
    { ...APPLE_ICON_SIZE }
  );
}

/**
 * 生成 1200×630 的社交分享（Open Graph / Twitter Card）封面图响应。
 */
export function createSocialImageResponse() {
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
            <PuddingMarkSvg size={72} />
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
                Navigation & Personal Start Page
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
            Static + Local Privacy Layer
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
            Curated Web Directory & Fast Browser Start Page
          </div>
          <div style={{ fontSize: 26, lineHeight: 1.4, color: "#475569" }}>
            Organized bookmarks across Frontend, AI, DevTools, ACG, and Daily
            utilities — with trilingual i18n, drag-and-drop sorting, and local
            JSON backup.
          </div>
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          {["Frontend & Docs", "AI Tools", "Dev & Cloud", "zh-CN / EN / JA"].map(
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
