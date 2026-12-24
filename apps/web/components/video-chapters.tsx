import { getVideoChapters } from "@/lib/youtube/chapters"
import { ChapterList } from "./chapter-list"

export async function VideoChapters({ videoId }: { videoId: string }) {
  const chapters = await getVideoChapters(videoId)
  if (chapters.length === 0) return null
  return <ChapterList chapters={chapters} />
}
