import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"

import { Reveal } from "@/components/landing/reveal"

// SEO-08: real answers to real questions people have before pasting a
// playlist — not filler. Also gives SEO-09 FAQPage schema something true to
// mark up later.
const FAQS = [
  {
    q: "Do I need to give PeakStreak access to my YouTube account?",
    a: "No. Paste any public playlist link — we only read its public metadata (title, videos, durations) from YouTube's API. We never ask for your YouTube login, watch history, or subscriptions.",
  },
  {
    q: "What if I watch at 1.5x or 2x speed?",
    a: "The estimate screen has a playback-speed adjuster (1x / 1.25x / 1.5x / 2x) that scales the runtime before computing your finish date — so the plan matches how you actually watch.",
  },
  {
    q: "What happens if I miss a day?",
    a: "Every week you get one free streak freeze. Miss a single day and it's covered automatically — your streak survives. Miss two days in the same week, or a day with no freeze left, and the streak resets.",
  },
  {
    q: "Is PeakStreak free?",
    a: "Yes, free forever — no card required to start tracking a playlist.",
  },
  {
    q: "What if a video in the playlist gets deleted or made private?",
    a: "We skip it automatically and tell you how many videos were unavailable — your count and runtime only reflect what you can actually watch.",
  },
  {
    q: "Can I take notes while watching?",
    a: "Yes — a notes panel sits beside the video for every lesson, autosaved as you type. When you finish the playlist, export every note as one document.",
  },
  {
    q: "Does this work for playlists with hundreds of videos?",
    a: "Yes. We paginate through the full playlist regardless of size, so a 300-video course gets the same accurate count and runtime as a 5-video one.",
  },
] as const

// SEO-09: same source of truth as the visible accordion, so the schema can
// never drift from what's actually on the page.
const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
}

export function Faq() {
  return (
    <Reveal as="section" className="mx-auto max-w-2xl px-4 pb-20 sm:pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <h2 className="ps-reveal text-center text-3xl font-medium tracking-[-0.04em] text-balance sm:text-4xl">
        Questions people ask before pasting a link
      </h2>
      <div className="ps-reveal mt-10" style={{ "--ps-delay": "0.1s" } as React.CSSProperties}>
        {/* keepMounted: answers stay in the DOM even when collapsed, so the
            content counts as real crawlable page text, not JS-hydration-only. */}
        <Accordion multiple={false} keepMounted>
          {FAQS.map(({ q, a }) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="text-left text-[15px]">{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-sm leading-relaxed">
                {a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </Reveal>
  )
}
