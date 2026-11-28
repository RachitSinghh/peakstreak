import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { SiteHeader } from "@/components/landing/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Markdown } from "@/components/blog/markdown"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What PeakStreak collects, why, and how to ask us about it.",
  alternates: { canonical: "/privacy" },
}

// SEO-05: PeakStreak requires signup and stores account data (progress, notes,
// email), so this describes what's actually collected — kept in sync with
// lib/db/schema.ts and lib/auth.ts rather than generic boilerplate.
const CONTENT = `
_Last updated: November 2026_

PeakStreak ("we," "our") helps you track how long a YouTube playlist takes to finish. This page explains what we collect, why, and what we don't do.

## What we collect

- **Account info:** your email address, and your name/profile photo if you sign in with Google or GitHub. If you sign up with email and a password instead, we store only a bcrypt hash of your password — never the password itself.
- **Playlist data:** when you paste a YouTube playlist link, we fetch its public metadata (title, video list, durations, thumbnails) from the YouTube Data API. This is public information about the playlist, not anything from your personal YouTube account.
- **Your progress:** which videos you've completed, your streak history, and the notes you write — notes are private to you and never shown to other users.
- **Optional profile info:** a display name, username, and bio, if you choose to set them.
- **Basic usage analytics:** anonymized product-usage events (e.g. "playlist added," "video completed") used to understand what's working, via Vercel Analytics.

## What we never do

- We never request access to your actual YouTube account, watch history, or subscriptions. Sign-in with Google only confirms your identity (name, email, photo) — nothing more.
- We never sell your data.
- We never show your notes, email, or activity to anyone but you (accepted followers can see streak/activity stats you've chosen to share — see the in-app follow settings; your notes are never shared with anyone).

## Who else sees it

- **YouTube/Google:** we call the public YouTube Data API to fetch playlist metadata; if you sign in with Google, Google confirms your identity to us.
- **Email provider:** if you have reminder emails turned on, our transactional email provider sends them on our behalf.
- **Hosting/infrastructure:** our database and hosting providers store data on our behalf under their own security practices; they don't use your data for anything else.

## Your choices

- Turn off reminder emails any time from Settings, or via the one-click unsubscribe link in any reminder email.
- Control whether your stats are visible to other users via the leaderboard and follow settings in the app.
- To request a copy of your data or to have your account and data deleted, reach us through the [feedback form](/feedback) — we don't yet have a self-service delete button, so this is handled manually, but we will act on it.

## Changes

If this policy changes in a way that matters, we'll update the date at the top of this page.

## Contact

Questions about this policy? Use the [feedback form](/feedback).
`.trim()

export default function PrivacyPage() {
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
          Privacy Policy
        </h1>
        <div className="mt-8">
          <Markdown>{CONTENT}</Markdown>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
