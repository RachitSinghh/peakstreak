import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { SiteHeader } from "@/components/landing/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Hero } from "@/components/landing/hero"
import { Features } from "@/components/landing/features"
import { StreakBand } from "@/components/landing/streak-band"
import { TaglineReveal } from "@/components/landing/tagline-reveal"
import { Testimonials } from "@/components/landing/testimonials"
import { Faq } from "@/components/landing/faq"

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"

const ORG_ID = `${APP_URL}/#organization`
const WEBSITE_ID = `${APP_URL}/#website`
const WEBPAGE_ID = `${APP_URL}/#webpage`

// SoftwareApplication + Organization + WebSite/WebPage structured data for
// rich results. Kept in sync with the metadata in app/layout.tsx.
// SEO-09: applicationCategory was EducationalApplication — wrong, this is a
// progress tracker, not educational content. WebSite/WebPage are new; they
// tie the graph together via @id and are what sitelinks-searchbox needs.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "PeakStreak",
      url: APP_URL,
      applicationCategory: "UtilityApplication",
      operatingSystem: "Web",
      description:
        "Paste a YouTube playlist. See exactly how long it takes. Actually finish it — with a real finish date, a daily streak, and a nudge the moment you slip.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: "PeakStreak",
      url: APP_URL,
    },
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: APP_URL,
      name: "PeakStreak",
      publisher: { "@id": ORG_ID },
    },
    {
      "@type": "WebPage",
      "@id": WEBPAGE_ID,
      url: APP_URL,
      name: "PeakStreak — actually finish the playlists you save",
      isPartOf: { "@id": WEBSITE_ID },
    },
  ],
}

// No auth() call here — the "logged-in → dashboard" redirect lives in proxy.ts,
// which keeps this marketing page statically prerendered (best TTFB/LCP).
export default function LandingPage() {
  return (
    <div className="min-h-svh overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader />

      <main>
        <Hero />
        <Features />
        <StreakBand />
        <TaglineReveal />
        <Testimonials />
        <Faq />

        {/* closing CTA */}
        <section className="mx-auto max-w-[1400px] px-4 sm:px-6 pt-20 pb-28 text-center sm:pt-28">
          <div className="border-border bg-card relative overflow-hidden rounded-xl border px-6 py-20">
            {/* lavender wash echoing the hero glow — the last premium beat */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(70% 120% at 50% 0%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 60%)",
              }}
            />
            <div className="relative">
              <h2 className="text-foreground mx-auto max-w-xl text-3xl font-medium tracking-[-0.04em] text-balance sm:text-4xl">
                Stop saving playlists. Start finishing them.
              </h2>
              <div className="mt-8 flex justify-center">
                <Button size="lg" render={<Link href="/signup" />}>
                  Create your free account
                  <ArrowRight className="size-4" />
                </Button>
              </div>
              <p className="text-muted-foreground mt-4 text-[13px]">
                Free forever, no card, and you start in under a minute.
              </p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
