"use client"

import { ChevronDown, ListVideo } from "lucide-react"

import { SEEK_EVENT } from "@/lib/seek-event"
import { formatClock } from "@/lib/time"

export function ChapterList({ chapters }: { chapters: { start: number; title: string }[] }) {
  return (
    <details open className="group border-border bg-card rounded-xl border">
      <summary className="text-muted-foreground hover:text-foreground flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium transition-colors [&::-webkit-details-marker]:hidden">
        <ListVideo className="size-4" />
        Chapters
        <span className="text-xs">({chapters.length})</span>
        <ChevronDown className="ml-auto size-4 transition-transform group-open:rotate-180" />
      </summary>
      <ul className="flex max-h-64 flex-col overflow-y-auto px-2 pb-2">
        {chapters.map((chapter) => (
          <li key={chapter.start}>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent(SEEK_EVENT, { detail: chapter.start }))}
              className="hover:bg-secondary/60 flex w-full items-baseline gap-3 rounded-md px-2 py-1.5 text-left text-sm transition-colors"
            >
              <span className="text-brand w-14 shrink-0 text-xs tabular-nums">{formatClock(chapter.start)}</span>
              <span className="truncate">{chapter.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}
