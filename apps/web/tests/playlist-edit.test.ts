import { beforeEach, describe, expect, it } from "vitest"

import { db, resetDb, schema, seedEnrollment, seedUser } from "./helpers"

import { removeVideos } from "@/lib/playlist-edit"
import { eq } from "drizzle-orm"

async function seedCustom(videoCount = 3) {
  const user = await seedUser()
  const seeded = await seedEnrollment({ userId: user.id, videoCount, durationSeconds: 600 })
  await db
    .update(schema.playlists)
    .set({ youtubePlaylistId: null })
    .where(eq(schema.playlists.id, seeded.playlist.id))
  return { user, ...seeded, ids: seeded.videos.map((v) => v.id) }
}

async function playlistRow(id: string) {
  return (await db.query.playlists.findFirst({ where: eq(schema.playlists.id, id) }))!
}

describe("removeVideos", () => {
  beforeEach(resetDb)

  it("removes the chosen videos and keeps the rest in order", async () => {
    const { user, enrollment, playlist, ids } = await seedCustom()
    await db.insert(schema.videoProgress).values([
      { userPlaylistId: enrollment.id, videoId: ids[0]!, isCompleted: true },
      { userPlaylistId: enrollment.id, videoId: ids[1]!, isCompleted: true },
    ])

    const result = await removeVideos(user.id, enrollment.id, [ids[0]!, ids[2]!])

    expect(result).toEqual({ nextVideoId: ids[1] })
    const left = await db.query.playlistVideos.findMany({
      where: eq(schema.playlistVideos.playlistId, playlist.id),
    })
    expect(left.map((l) => l.videoId)).toEqual([ids[1]])
    const progress = await db.query.videoProgress.findMany()
    expect(progress.map((p) => p.videoId)).toEqual([ids[1]])
    const row = await playlistRow(playlist.id)
    expect([row.videoCount, row.totalDurationSeconds]).toEqual([1, 600])
  })

  it("removes everything and leaves an empty playlist", async () => {
    const { user, enrollment, playlist, ids } = await seedCustom()
    const result = await removeVideos(user.id, enrollment.id, ids)
    expect(result).toEqual({ nextVideoId: null })
    const row = await playlistRow(playlist.id)
    expect([row.videoCount, row.totalDurationSeconds]).toEqual([0, 0])
    const kept = await db.query.userPlaylists.findFirst({
      where: eq(schema.userPlaylists.id, enrollment.id),
    })
    expect(kept!.status).toBe("active")
  })

  it("completes the playlist when the videos left are all finished", async () => {
    const { user, enrollment, ids } = await seedCustom()
    await db
      .insert(schema.videoProgress)
      .values({ userPlaylistId: enrollment.id, videoId: ids[0]!, isCompleted: true })
    await removeVideos(user.id, enrollment.id, [ids[1]!, ids[2]!])
    const row = await db.query.userPlaylists.findFirst({
      where: eq(schema.userPlaylists.id, enrollment.id),
    })
    expect(row!.status).toBe("completed")
    expect(row!.completedAt).not.toBeNull()
  })

  it("keeps notes for removed videos", async () => {
    const { user, enrollment, ids } = await seedCustom()
    await db.insert(schema.noteEntries).values({
      userId: user.id,
      videoId: ids[0]!,
      userPlaylistId: enrollment.id,
      body: "keep me",
    })
    await removeVideos(user.id, enrollment.id, [ids[0]!])
    expect(await db.query.noteEntries.findMany()).toHaveLength(1)
  })

  it("refuses imported playlists, other users, empty and malformed input", async () => {
    const { user, enrollment, playlist, ids } = await seedCustom()
    const other = await seedUser()
    const imported = await seedEnrollment({ userId: user.id, videoCount: 1 })

    expect(await removeVideos(other.id, enrollment.id, ids)).toHaveProperty("error")
    expect(await removeVideos(user.id, imported.enrollment.id, [imported.videos[0]!.id])).toHaveProperty("error")
    expect(await removeVideos(user.id, enrollment.id, [])).toHaveProperty("error")
    expect(await removeVideos(user.id, enrollment.id, ["nope"])).toHaveProperty("error")
    expect(await removeVideos(user.id, "nope", ids)).toHaveProperty("error")
    expect((await playlistRow(playlist.id)).videoCount).toBe(3)
    expect(await db.query.playlistVideos.findMany({
      where: eq(schema.playlistVideos.playlistId, imported.playlist.id),
    })).toHaveLength(1)
  })
})
