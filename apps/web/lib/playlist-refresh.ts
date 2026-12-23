import { and, asc, eq, isNotNull, lt, ne } from "drizzle-orm"

import { db, schema } from "@/lib/db"
import { env } from "@/lib/env"
import { getOrSyncPlaylist } from "@/lib/youtube/cache"

const MAX_PER_CALL = 5

export async function refreshUserPlaylists(userId: string): Promise<void> {
  const cutoff = new Date(Date.now() - env().PLAYLIST_SYNC_TTL_HOURS * 3600 * 1000)
  const stale = await db
    .select({ youtubePlaylistId: schema.playlists.youtubePlaylistId })
    .from(schema.userPlaylists)
    .innerJoin(schema.playlists, eq(schema.userPlaylists.playlistId, schema.playlists.id))
    .where(
      and(
        eq(schema.userPlaylists.userId, userId),
        ne(schema.userPlaylists.status, "archived"),
        isNotNull(schema.playlists.youtubePlaylistId),
        lt(schema.playlists.lastSyncedAt, cutoff),
      ),
    )
    .orderBy(asc(schema.playlists.lastSyncedAt))
    .limit(MAX_PER_CALL)

  for (const { youtubePlaylistId } of stale) {
    try {
      await getOrSyncPlaylist(youtubePlaylistId!)
    } catch (error) {
      console.warn(`[youtube] background refresh failed for ${youtubePlaylistId}`, error)
    }
  }
}
