import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { Wordmark } from "@/components/wordmark"

/**
 * SEO-01: a real branded 404 instead of the old behaviour of redirecting
 * every unmatched path to /login. Reuses the existing `.ps-flicker` (streak
 * flame) and `.ps-drift` (ambient glow) keyframes from globals.css — no new
 * animation code, just a flame that's going out instead of staying lit.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-4 py-20 text-center">
      <Link href="/">
        <Wordmark className="text-base" />
      </Link>

      <div className="border-border bg-card/60 relative mt-10 flex flex-col items-center overflow-hidden rounded-3xl border px-10 py-16 sm:px-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 100% at 50% 0%, rgba(240,136,62,0.08), transparent 60%)",
          }}
        />

        <div className="relative">
          {/* wisp of smoke — reuses the hero's ambient drift */}
          <svg
            aria-hidden
            viewBox="0 0 40 60"
            className="ps-drift absolute -top-10 left-1/2 h-16 w-10 -translate-x-1/2 opacity-30"
          >
            <path
              d="M20 60C20 50 10 46 10 36C10 28 20 26 20 18"
              fill="none"
              stroke="#8b8b94"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>

          {/* the flame — dimmed and flickering down, not out, per the streak-band's
              existing visual language but grey instead of lit ember-orange */}
          <span className="ps-flicker block" style={{ "--ps-flicker-jitter": "0.4s" } as React.CSSProperties}>
            <svg aria-hidden viewBox="0 0 64 64" className="size-20 sm:size-24">
              <defs>
                <linearGradient id="ps-404-flame" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="#6b6b74" />
                  <stop offset="100%" stopColor="#a9a9b4" />
                </linearGradient>
              </defs>
              <path
                d="M32 4C24 16 14 24 14 38C14 50 22 58 32 58C42 58 50 50 50 38C50 30 46 26 42 22C42 30 36 32 34 28C31 22 36 14 32 4Z"
                fill="url(#ps-404-flame)"
              />
            </svg>
          </span>
        </div>

        <h1 className="relative mt-8 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          404 — this page never lit up.
        </h1>
        <p className="text-muted-foreground relative mt-3 max-w-sm text-sm leading-relaxed">
          The link&rsquo;s gone cold — nothing&rsquo;s here. Let&rsquo;s get you back before your
          streak notices you&rsquo;re gone.
        </p>

        <Button size="lg" className="relative mt-8" render={<Link href="/" />}>
          Back to PeakStreak
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}
