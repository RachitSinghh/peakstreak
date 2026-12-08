import { ChevronDown, Link2 } from "lucide-react"

import { getVideoLinks } from "@/lib/youtube/links"

export async function VideoLinks({ videoId }: { videoId: string }) {
  const links = await getVideoLinks(videoId)
  if (links.length === 0) return null

  return (
    <details className="group border-border bg-card rounded-xl border">
      <summary className="text-muted-foreground hover:text-foreground flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium transition-colors [&::-webkit-details-marker]:hidden">
        <Link2 className="size-4" />
        Links from this video
        <span className="text-xs">({links.length})</span>
        <ChevronDown className="ml-auto size-4 transition-transform group-open:rotate-180" />
      </summary>
      <ul className="flex flex-col gap-1.5 px-4 pb-3">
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
    </details>
  )
}
