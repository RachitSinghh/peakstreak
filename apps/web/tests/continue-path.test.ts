import { beforeEach, describe, expect, it } from "vitest"

import { db, resetDb, schema, seedEnrollment, seedUser } from "./helpers"

import { continuePath } from "@/lib/progress"

describe("continuePath", () => {
  beforeEach(resetDb)

  it("points at the first unfinished video of the playlist", async () => {
    const user = await seedUser()
    const { enrollment, videos } = await seedEnrollment({ userId: user.id, videoCount: 3 })
    await db
      .insert(schema.videoProgress)
      .values({ userPlaylistId: enrollment.id, videoId: videos[0]!.id, isCompleted: true })
    expect(await continuePath(enrollment.id)).toBe(
      `/playlists/${enrollment.id}/watch/${videos[1]!.id}`,
    )
  })

  it("falls back to the dashboard when nothing is left to watch", async () => {
    const user = await seedUser()
    const { enrollment, videos } = await seedEnrollment({ userId: user.id, videoCount: 1 })
    await db
      .insert(schema.videoProgress)
      .values({ userPlaylistId: enrollment.id, videoId: videos[0]!.id, isCompleted: true })
    expect(await continuePath(enrollment.id)).toBe("/dashboard")
  })
})
