import { eq } from "drizzle-orm"

import { db, schema } from "@/lib/db"
import { fetchTopComments, fetchVideoDescription } from "./client"

export interface Chapter {
  start: number
  title: string
}

const STAMP = String.raw`(?:(\d{1,2}):)?(\d{1,2}):(\d{2})`
const LEADING = new RegExp(String.raw`^[^\p{L}\p{N}]*${STAMP}[^\p{L}\p{N}]*(.+)$`, "u")
const TRAILING = new RegExp(String.raw`^(.+?)[\s\-–—:(\[]*${STAMP}[)\]]*$`, "u")
const MIN_CHAPTERS = 3

function toChapter(match: RegExpMatchArray, titleIndex: number, stampIndex: number): Chapter {
  const [h, m, s] = [match[stampIndex], match[stampIndex + 1], match[stampIndex + 2]]
  return {
    start: Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s),
    title: match[titleIndex]!.trim(),
  }
}

export function parseChapters(text: string, durationSeconds: number): Chapter[] {
  const chapters: Chapter[] = []
  for (const line of text.split("\n")) {
    const trimmed = line.trim()
    const lead = trimmed.match(LEADING)
    const found = lead ? toChapter(lead, 4, 1) : trimmed.match(TRAILING) && toChapter(trimmed.match(TRAILING)!, 1, 2)
    if (!found || !found.title) continue
    const previous = chapters.at(-1)
    if (found.start >= durationSeconds || (previous && found.start <= previous.start)) continue
    chapters.push(found)
  }
  return chapters.length >= MIN_CHAPTERS ? chapters : []
}

async function chaptersFromComments(youtubeVideoId: string, durationSeconds: number) {
  const comments = await fetchTopComments(youtubeVideoId)
  for (const comment of comments) {
    const chapters = parseChapters(comment, durationSeconds)
    if (chapters.length) return chapters
  }
  return []
}

export async function getVideoChapters(videoId: string): Promise<Chapter[]> {
  const video = await db.query.videos.findFirst({
    where: eq(schema.videos.id, videoId),
    columns: { youtubeVideoId: true, durationSeconds: true, chapters: true },
  })
  if (!video) return []
  if (video.chapters) return video.chapters

  let chapters: Chapter[]
  try {
    const description = await fetchVideoDescription(video.youtubeVideoId)
    chapters = parseChapters(description ?? "", video.durationSeconds)
    if (!chapters.length) {
      try {
        chapters = await chaptersFromComments(video.youtubeVideoId, video.durationSeconds)
      } catch (error) {
        if (!(error instanceof Error && error.message.includes("disabled"))) throw error
      }
    }
  } catch (error) {
    console.warn(`[chapters] fetch failed for ${video.youtubeVideoId}`, error)
    return []
  }

  await db.update(schema.videos).set({ chapters }).where(eq(schema.videos.id, videoId))
  return chapters
}
