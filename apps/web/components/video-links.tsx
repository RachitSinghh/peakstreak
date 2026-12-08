import { Link2 } from "lucide-react"

import { getVideoLinks } from "@/lib/youtube/links"

export async function VideoLinks({ videoId }: { videoId: string }) {
  const links = await getVideoLinks(videoId)
  if (links.length === 0) return null

  return (
    <section className="border-border bg-card rounded-xl border px-4 py-3">
      <h2 className="text-muted-foreground mb-2 flex items-center gap-2 text-sm font-medium">
        <Link2 className="size-4" />
        Links from this video
      </h2>
      <ul className="flex flex-col gap-1.5">
        {links.map((link) => (
          <li key={link.url} className="min-w-0">
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="hover:text-brand flex min-w-0 items-baseline gap-2 text-sm transition-colors"
            >
              <span className="truncate font-medium">{link.label}</span>
              <span className="text-muted-foreground shrink-0 text-xs">
                {new URL(link.url).hostname.replace(/^www\./, "")}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
