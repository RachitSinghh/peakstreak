import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { eq } from "drizzle-orm"

import { db, resetDb, schema, seedUser } from "./helpers"
import { stubYouTubeFetch } from "./youtube-stub"

import { refreshUserPlaylists } from "@/lib/playlist-refresh"
import { getOrSyncPlaylist, reopenFinishedEnrollments } from "@/lib/youtube/cache"

const DAY = 24 * 3600 * 1000

async function enrolledStale(userId: string, youtubeId: string, ids: string[]) {
  stubYouTubeFetch({ videos: ids.map((id) => ({ id })) })
  const { playlist } = await getOrSyncPlaylist(youtubeId)
  await db
    .update(schema.playlists)
    .set({ lastSyncedAt: new Date(Date.now() - 2 * DAY) })
    .where(eq(schema.playlists.id, playlist.id))
  const [enrollment] = await db
    .insert(schema.userPlaylists)
    .values({ userId, playlistId: playlist.id, paceType: "videos_per_day", paceValue: 1 })
    .returning()
  return { playlist, enrollment: enrollment! }
}

async function finishAll(enrollmentId: string, playlistId: string) {
  const rows = await db.query.playlistVideos.findMany({
    where: eq(schema.playlistVideos.playlistId, playlistId),
  })
  await db.insert(schema.videoProgress).values(
    rows.map((r) => ({ userPlaylistId: enrollmentId, videoId: r.videoId, isCompleted: true })),
  )
  await db
    .update(schema.userPlaylists)
    .set({ status: "completed", completedAt: new Date() })
    .where(eq(schema.userPlaylists.id, enrollmentId))
}

async function playlistOf(id: string) {
  return (await db.query.playlists.findFirst({ where: eq(schema.playlists.id, id) }))!
}

describe("refreshUserPlaylists", () => {
  beforeEach(resetDb)
  afterEach(() => vi.unstubAllGlobals())

  it("picks up a video the tutor added upstream", async () => {
    const user = await seedUser()
    const { playlist } = await enrolledStale(user.id, "PLREFRESH1", ["r-a", "r-b"])
    stubYouTubeFetch({ videos: [{ id: "r-a" }, { id: "r-b" }, { id: "r-c" }] })
    await refreshUserPlaylists(user.id)
    expect((await playlistOf(playlist.id)).videoCount).toBe(3)
  })

  it("makes no YouTube call for a playlist synced within the last day", async () => {
    const user = await seedUser()
    const { playlist } = await enrolledStale(user.id, "PLREFRESH2", ["r-a"])
    await db
      .update(schema.playlists)
      .set({ lastSyncedAt: new Date() })
      .where(eq(schema.playlists.id, playlist.id))
    const fetchMock = stubYouTubeFetch({ videos: [{ id: "r-a" }, { id: "r-b" }] })
    await refreshUserPlaylists(user.id)
    expect(fetchMock).not.toHaveBeenCalled()
    expect((await playlistOf(playlist.id)).videoCount).toBe(1)
  })

  it("reopens a finished playlist when new videos arrive", async () => {
    const user = await seedUser()
    const { playlist, enrollment } = await enrolledStale(user.id, "PLREFRESH3", ["r-a", "r-b"])
    await finishAll(enrollment.id, playlist.id)
    stubYouTubeFetch({ videos: [{ id: "r-a" }, { id: "r-b" }, { id: "r-c" }] })
    await refreshUserPlaylists(user.id)
    const row = await db.query.userPlaylists.findFirst({
      where: eq(schema.userPlaylists.id, enrollment.id),
    })
    expect(row!.status).toBe("active")
    expect(row!.completedAt).toBeNull()
  })

  it("keeps a finished playlist finished when nothing new arrived", async () => {
    const user = await seedUser()
    const { playlist, enrollment } = await enrolledStale(user.id, "PLREFRESH4", ["r-a", "r-b"])
    await finishAll(enrollment.id, playlist.id)
    stubYouTubeFetch({ videos: [{ id: "r-a" }, { id: "r-b" }] })
    await refreshUserPlaylists(user.id)
    const row = await db.query.userPlaylists.findFirst({
      where: eq(schema.userPlaylists.id, enrollment.id),
    })
    expect(row!.status).toBe("completed")
  })

  it("skips archived and custom playlists", async () => {
    const user = await seedUser()
    const { enrollment } = await enrolledStale(user.id, "PLREFRESH5", ["r-a"])
    await db
      .update(schema.userPlaylists)
      .set({ status: "archived" })
      .where(eq(schema.userPlaylists.id, enrollment.id))
    const [custom] = await db
      .insert(schema.playlists)
      .values({ youtubePlaylistId: null, title: "Mine", lastSyncedAt: new Date(Date.now() - 2 * DAY) })
      .returning()
    await db
      .insert(schema.userPlaylists)
      .values({ userId: user.id, playlistId: custom!.id, paceType: "videos_per_day", paceValue: 1 })
    const fetchMock = stubYouTubeFetch({ videos: [{ id: "r-a" }] })
    await refreshUserPlaylists(user.id)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("refreshes at most 5 playlists per call", async () => {
    const user = await seedUser()
    for (let i = 0; i < 6; i++) await enrolledStale(user.id, `PLREFRESHCAP${i}`, [`cap-${i}`])
    const fetchMock = stubYouTubeFetch({ videos: [{ id: "cap-x" }] })
    await refreshUserPlaylists(user.id)
    const playlistCalls = fetchMock.mock.calls.filter(([url]) =>
      new URL(String(url)).pathname.endsWith("/playlists"),
    )
    expect(playlistCalls).toHaveLength(5)
  })

  it("never throws when YouTube is down", async () => {
    const user = await seedUser()
    await enrolledStale(user.id, "PLREFRESH6", ["r-a"])
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })))
    await expect(refreshUserPlaylists(user.id)).resolves.toBeUndefined()
  })

  it("reopens a finished custom playlist once a video is added to it", async () => {
    const user = await seedUser()
    const { playlist, enrollment } = await enrolledStale(user.id, "PLREFRESH7", ["r-a"])
    await db
      .update(schema.playlists)
      .set({ youtubePlaylistId: null })
      .where(eq(schema.playlists.id, playlist.id))
    await finishAll(enrollment.id, playlist.id)
    const [video] = await db
      .insert(schema.videos)
      .values({ youtubeVideoId: "r-new", title: "New", durationSeconds: 60 })
      .returning()
    await db
      .insert(schema.playlistVideos)
      .values({ playlistId: playlist.id, videoId: video!.id, position: 5 })
    await db.update(schema.playlists).set({ videoCount: 2 }).where(eq(schema.playlists.id, playlist.id))
    await reopenFinishedEnrollments(playlist.id)
    const row = await db.query.userPlaylists.findFirst({
      where: eq(schema.userPlaylists.id, enrollment.id),
    })
    expect(row!.status).toBe("active")
  })
})
