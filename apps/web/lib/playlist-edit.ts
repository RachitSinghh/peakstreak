import { and, asc, eq, inArray, sql } from "drizzle-orm"
import { z } from "zod"

import { db, schema } from "@/lib/db"

const input = z.object({
  enrollmentId: z.string().uuid(),
  videoIds: z.array(z.string().uuid()).min(1),
})

export type RemoveVideosResult = { nextVideoId: string | null } | { error: string }

export async function removeVideos(
  userId: string,
  enrollmentId: string,
  videoIds: string[],
): Promise<RemoveVideosResult> {
  const parsed = input.safeParse({ enrollmentId, videoIds })
  if (!parsed.success) return { error: "Pick at least one video to remove." }

  const enrollment = await db.query.userPlaylists.findFirst({
    where: and(
      eq(schema.userPlaylists.id, enrollmentId),
      eq(schema.userPlaylists.userId, userId),
    ),
  })
  if (!enrollment) return { error: "Playlist not found." }
  const playlist = await db.query.playlists.findFirst({
    where: eq(schema.playlists.id, enrollment.playlistId),
  })
  if (!playlist || playlist.youtubePlaylistId !== null) {
    return { error: "You can only remove videos from a custom playlist." }
  }

  const playlistId = playlist.id
  return db.transaction(async (tx) => {
    await tx
      .delete(schema.playlistVideos)
      .where(
        and(
          eq(schema.playlistVideos.playlistId, playlistId),
          inArray(schema.playlistVideos.videoId, parsed.data.videoIds),
        ),
      )
    await tx
      .delete(schema.videoProgress)
      .where(
        and(
          eq(schema.videoProgress.userPlaylistId, enrollmentId),
          inArray(schema.videoProgress.videoId, parsed.data.videoIds),
        ),
      )

    await tx
      .update(schema.playlists)
      .set({
        videoCount: sql`(select count(*) from playlist_videos where playlist_id = ${playlistId})`,
        totalDurationSeconds: sql`(select coalesce(sum(v.duration_seconds), 0) from playlist_videos pv join videos v on v.id = pv.video_id where pv.playlist_id = ${playlistId})`,
        unembeddableCount: sql`(select count(*) from playlist_videos pv join videos v on v.id = pv.video_id where pv.playlist_id = ${playlistId} and v.is_embeddable = false)`,
        updatedAt: new Date(),
      })
      .where(eq(schema.playlists.id, playlistId))

    const remaining = await tx
      .select({ videoId: schema.playlistVideos.videoId, completed: schema.videoProgress.isCompleted })
      .from(schema.playlistVideos)
      .leftJoin(
        schema.videoProgress,
        and(
          eq(schema.videoProgress.videoId, schema.playlistVideos.videoId),
          eq(schema.videoProgress.userPlaylistId, enrollmentId),
        ),
      )
      .where(eq(schema.playlistVideos.playlistId, playlistId))
      .orderBy(asc(schema.playlistVideos.position))

    const allDone = remaining.length > 0 && remaining.every((r) => r.completed)
    if (allDone && enrollment.status === "active") {
      const now = new Date()
      await tx
        .update(schema.userPlaylists)
        .set({ status: "completed", completedAt: now, updatedAt: now })
        .where(eq(schema.userPlaylists.id, enrollmentId))
    }

    return { nextVideoId: remaining[0]?.videoId ?? null }
  })
}
