import { ImageResponse } from "next/og"

import { resolveAlias } from "@/lib/playlist-share"

export const alt = "Shared PeakStreak playlist"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function SharedPlaylistImage({
  params,
}: {
  params: Promise<{ alias: string }>
}) {
  const { alias } = await params
  const playlist = await resolveAlias(alias)

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          background: "#0e0d0d",
          padding: "64px",
          gap: "48px",
          alignItems: "center",
        }}
      >
        {playlist?.thumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={playlist.thumbnailUrl}
            alt=""
            width={560}
            height={315}
            style={{ borderRadius: "20px", objectFit: "cover" }}
          />
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 28, color: "#fafafa" }}>
            Peak<span style={{ color: "#c6fe1e" }}>Streak</span>
          </div>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 600, color: "#fafafa", lineHeight: 1.1 }}>
            {playlist?.title ?? "Shared playlist"}
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#c6fe1e" }}>
            Save your own copy
          </div>
        </div>
      </div>
    ),
    { ...size },
  )
}
