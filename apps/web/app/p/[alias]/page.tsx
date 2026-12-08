import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { Button } from "@workspace/ui/components/button"

import { auth } from "@/lib/auth"
import { SaveSharedButton } from "@/components/save-shared-button"
import { formatDuration } from "@/lib/pace"
import { resolveAlias } from "@/lib/playlist-share"

type Props = { params: Promise<{ alias: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { alias } = await params
  const playlist = await resolveAlias(alias)
  if (!playlist) return { title: "Shared playlist", robots: { index: false } }
  const description = `${playlist.videoCount} videos${
    playlist.totalDurationSeconds > 0 ? ` · ${formatDuration(playlist.totalDurationSeconds)}` : ""
  }. Save your own copy on PeakStreak.`
  return {
    title: playlist.title,
    description,
    robots: { index: false },
    openGraph: { title: playlist.title, description },
    twitter: { title: playlist.title, description },
  }
}

export default async function SharedPlaylistPage({ params }: Props) {
  const { alias } = await params
  const [playlist, session] = await Promise.all([resolveAlias(alias), auth()])

  if (!playlist) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="mb-2 text-xl font-semibold">This link is no longer valid</h1>
        <p className="text-muted-foreground mb-6 text-sm">
          The playlist may have been deleted or the link is incorrect.
        </p>
        <Button size="sm" render={<Link href="/dashboard" />}>
          Go to dashboard
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="border-border overflow-hidden rounded-xl border">
        {playlist.thumbnailUrl && (
          <div className="relative aspect-video w-full bg-black">
            <Image
              src={playlist.thumbnailUrl}
              alt=""
              fill
              sizes="(min-width: 640px) 28rem, 100vw"
              className="object-cover"
            />
          </div>
        )}
        <div className="flex flex-col gap-4 p-5">
          <div>
            <p className="text-muted-foreground text-xs">Shared playlist</p>
            <h1 className="text-lg font-semibold">{playlist.title}</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              {playlist.videoCount} {playlist.videoCount === 1 ? "video" : "videos"}
              {playlist.totalDurationSeconds > 0 &&
                ` · ${formatDuration(playlist.totalDurationSeconds)}`}
            </p>
          </div>
          {session?.user ? (
            <SaveSharedButton alias={alias} />
          ) : (
            <Button
              className="w-full"
              render={<Link href={`/login?callbackUrl=${encodeURIComponent(`/p/${alias}`)}`} />}
            >
              Log in to save
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
