import { ImageResponse } from "next/og"

// Dynamically-generated social share image (1200×630). Next wires this up as
// og:image and twitter:image automatically — no static asset to maintain.

export const alt = "PeakStreak — actually finish the playlists you save"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0e0d0d",
          padding: "72px",
          fontFamily: "sans-serif",
        }}
      >
        {/* soft lavender glow, top-right */}
        <div
          style={{
            position: "absolute",
            top: "-160px",
            right: "-120px",
            width: "520px",
            height: "520px",
            borderRadius: "9999px",
            background: "radial-gradient(circle, rgba(198,254,30,0.25), transparent 62%)",
          }}
        />
        <div style={{ display: "flex", fontSize: 30, fontWeight: 600, color: "#fafafa" }}>
          Peak<span style={{ color: "#c6fe1e" }}>Streak</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              fontSize: 68,
              fontWeight: 600,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
              color: "#fafafa",
              maxWidth: "900px",
            }}
          >
            <span>YouTube keeps you watching. PeakStreak makes you&nbsp;</span>
            <span style={{ color: "#c6fe1e" }}>finish.</span>
          </div>
          <div style={{ fontSize: 30, color: "#8a8f98", maxWidth: "820px" }}>
            Paste a YouTube playlist. See exactly how long it takes. Actually finish it.
          </div>
        </div>
      </div>
    ),
    { ...size },
  )
}
