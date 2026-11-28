import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { SiteHeader } from "@/components/landing/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Markdown } from "@/components/blog/markdown"

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The basic terms for using PeakStreak.",
  alternates: { canonical: "/terms" },
}

// SEO-05: PeakStreak is free with no billing yet (PS-17 is deferred), so this
// stays short and plain rather than importing boilerplate subscription/refund
// clauses for a feature that doesn't exist.
const CONTENT = `
_Last updated: November 2026_

These are the terms for using PeakStreak. By creating an account, you agree to them.

## What PeakStreak is

PeakStreak is a free tool that helps you plan and track finishing YouTube playlists: it estimates how long a playlist will take, tracks your progress and streaks, and lets you keep private notes. It is not affiliated with YouTube or Google.

## Your account

- You're responsible for keeping your login credentials secure.
- You must be old enough to legally consent to these terms in your country (generally 13+, subject to local law).
- One account per person. Don't share accounts or impersonate someone else.

## Acceptable use

- Only paste playlists you have a right to reference — PeakStreak only reads public YouTube playlist metadata, so this is rarely an issue, but don't use the service to harass, spam, or scrape at a scale that disrupts it for other users.
- Don't attempt to break, bypass, or abuse the service's security, rate limits, or data belonging to other users.

## Content you create

Your notes, display name, and bio are yours. We store them to provide the service and don't claim ownership over them. See the [Privacy Policy](/privacy) for how they're handled.

## No warranty

PeakStreak is provided "as is." We try to keep estimates and tracking accurate, but playlist data comes from YouTube's public API and can change or become unavailable outside our control. We're not liable for lost streaks, lost notes, or any other damages arising from using (or not being able to use) the service, to the maximum extent the law allows.

## Changes to the service or these terms

PeakStreak is an early-stage, actively changing product. We may change, pause, or discontinue features, and we may update these terms — if a change is material, we'll update the date at the top of this page.

## Ending your account

You can stop using PeakStreak at any time. To request your account and data be deleted, use the [feedback form](/feedback).

## Contact

Questions about these terms? Use the [feedback form](/feedback).
`.trim()

export default function TermsPage() {
  return (
    <div className="min-h-svh overflow-x-clip">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 pt-28 pb-24 sm:pt-36">
        <Link
          href="/"
          className="text-muted-foreground hover:text-foreground mb-10 inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft className="size-4" />
          Back home
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Terms of Service
        </h1>
        <div className="mt-8">
          <Markdown>{CONTENT}</Markdown>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
