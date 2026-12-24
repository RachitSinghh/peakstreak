import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { notFound } from "next/navigation"
import { after } from "next/server"
import { and, asc, eq } from "drizzle-orm"
import { ClipboardList } from "lucide-react"

import { requireUserId } from "@/lib/auth"
import { db, schema } from "@/lib/db"
import { requireEnrollment } from "@/lib/dashboard"
import { refreshUserPlaylists } from "@/lib/playlist-refresh"
import { getTodosForVideo } from "@/lib/todos"
import { VideoChapters } from "@/components/video-chapters"
import { VideoLinks } from "@/components/video-links"
import { WatchView } from "@/components/watch-view"

export const metadata: Metadata = { title: "Watch" }

export default async function WatchPage({
  params,
}: {
  params: Promise<{ enrollmentId: string; videoId: string }>
}) {
  const userId = await requireUserId()
  after(() => refreshUserPlaylists(userId))
  const { enrollmentId, videoId } = await params

  const enrollment = await requireEnrollment(userId, enrollmentId)
  if (!enrollment) notFound()

  const playlist = await db.query.playlists.findFirst({
    where: eq(schema.playlists.id, enrollment.playlistId),
  })
  if (!playlist) notFound()

  const rows = await db
    .select({
      id: schema.videos.id,
      youtubeVideoId: schema.videos.youtubeVideoId,
      title: schema.videos.title,
      durationSeconds: schema.videos.durationSeconds,
      thumbnailUrl: schema.videos.thumbnailUrl,
      isEmbeddable: schema.videos.isEmbeddable,
      position: schema.playlistVideos.position,
      isCompleted: schema.videoProgress.isCompleted,
      secondsWatched: schema.videoProgress.secondsWatched,
      furthestPositionSeconds: schema.videoProgress.furthestPositionSeconds,
    })
    .from(schema.playlistVideos)
    .innerJoin(schema.videos, eq(schema.playlistVideos.videoId, schema.videos.id))
    .leftJoin(
      schema.videoProgress,
      and(
        eq(schema.videoProgress.videoId, schema.videos.id),
        eq(schema.videoProgress.userPlaylistId, enrollmentId),
      ),
    )
    .where(
      and(
        eq(schema.playlistVideos.playlistId, enrollment.playlistId),
        eq(schema.videos.isAvailable, true),
      ),
    )
    .orderBy(asc(schema.playlistVideos.position))

  const videos = rows.map((r) => ({
    id: r.id,
    youtubeVideoId: r.youtubeVideoId,
    title: r.title,
    durationSeconds: r.durationSeconds,
    thumbnailUrl: r.thumbnailUrl,
    isEmbeddable: r.isEmbeddable,
    position: r.position,
    isCompleted: r.isCompleted ?? false,
    secondsWatched: r.secondsWatched ?? 0,
  }))

  const current = videos.find((v) => v.id === videoId)
  if (!current) notFound()

  // FT reverse-link: surface any task the user made from this video.
  const linkedTasks = await getTodosForVideo(userId, videoId)
  const openTask = linkedTasks.find((t) => !t.completed) ?? linkedTasks[0]

  return (
    <>
      {openTask && (
        <Link
          href="/tasks"
          className="border-border bg-muted/40 hover:bg-muted mb-3 flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors"
        >
          <ClipboardList className="text-brand size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate">
            In your tasks: <span className="font-medium">{openTask.title}</span>
            {openTask.completed ? " · done" : ` · ~${openTask.estimatedDurationMinutes}m`}
          </span>
          <span className="text-muted-foreground shrink-0 text-xs">View →</span>
        </Link>
      )}
      <WatchView
        enrollmentId={enrollmentId}
        playlistId={playlist.id}
        playlistTitle={playlist.title}
        videos={videos}
        currentVideoId={videoId}
        initialSecondsWatched={current.secondsWatched}
        resumePositionSeconds={rows.find((r) => r.id === videoId)?.furthestPositionSeconds ?? 0}
        isCustom={playlist.youtubePlaylistId === null}
        task={
          openTask && !openTask.completed
            ? { id: openTask.id, estimatedDurationMinutes: openTask.estimatedDurationMinutes }
            : null
        }
        links={
          <>
            <Suspense fallback={null}>
              <VideoChapters videoId={videoId} />
            </Suspense>
            <Suspense fallback={null}>
              <VideoLinks videoId={videoId} />
            </Suspense>
          </>
        }
      />
    </>
  )
}
