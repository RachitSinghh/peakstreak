# PeakStreak — SEO Audit Ticket List

Source: full `/seo audit` of `peakstreak-web-seven.vercel.app` (10 parallel sub-agent audits: technical, content, schema, sitemap, performance, visual, GEO, agentic, SXO, backlinks). Tickets are grouped by priority so you know what to work on next — **High** first, then **Medium**, then **Low**. Within each bucket, tickets are roughly in the order dependencies demand.

**Priority labels:** `High` (do this first — either blocks growth or is actively losing signups/rankings) · `Medium` (fix within the month — real but not urgent) · `Low` (backlog polish)

Each ticket says what to fix, **why it matters and how the fix helps growth** (not just "SEO best practice"), and acceptance criteria to know when it's done.

---

## High Priority

## SEO-01: Fix Soft-404 Middleware + Build a Real Branded Error Page — ✅ DONE

**Priority:** High
**Dependencies:** None
**Status:** Done. `apps/web/proxy.ts` flipped from a public-page blocklist to a `PROTECTED_PAGE_PREFIXES` allowlist, so unmatched/mistyped paths fall through to Next's router instead of redirecting to `/login`. New `apps/web/app/not-found.tsx` — flickering-flame SVG reusing the existing `.ps-flicker`/`.ps-drift` keyframes, no new CSS or dependency. Verified live against a local production build (`pnpm --filter web build && pnpm --filter web start`).

**Description**
The auth middleware currently catches *any* unmatched path (a typo'd URL, a dead backlink, a case-mismatched route like `/Blog` vs `/blog`) and 307-redirects it to `/login` instead of returning a real 404. Verified directly: hitting a random nonexistent path returns a 307 to `/login?callbackUrl=...`, not a 404. Fix the middleware matcher/config so unmatched paths fall through to a proper not-found response instead of the auth gate.

While fixing this, replace the default Next.js 404 with a real branded error screen — not a plain "404" text block. Build it as an SVG illustration (something on-theme: a paused progress bar, an unplugged playlist icon, a flame that's gone out — matches the streak/flame branding already used on the dashboard) with a small CSS/SVG animation (a subtle loop, not Lottie/video — keep it dependency-free) and a clear "Back to PeakStreak" CTA.

**Why it matters / growth impact**
Three independent audits (technical, agentic, SXO) hit this same bug — it's not a one-off, it's a structural crawl problem. Google and AI crawlers (GPTBot, ClaudeBot, PerplexityBot) can't tell a real page from a missing one, which either wastes crawl budget or gets the whole domain treated as having index bloat. Every mistyped backlink or old shared link currently dumps a visitor on a login wall instead of a clear "page not found" — that's a silent, unnecessary drop-off. A polished error page with personality also does a small amount of brand-reinforcement work on an otherwise dead-end page, instead of looking broken.

**Acceptance criteria**
- [x] `curl -I` on a random nonexistent path returns `404`, not a `307` to `/login`. (Verified: `/some-truly-random-nonexistent-path-abc123` → 404.)
- [x] `/Blog` (wrong case) returns a real 404 or redirects to the correct canonical `/blog`, not to login. (Verified: `/Blog` → 404, `/blog` → 200.)
- [x] Static assets (already working, e.g. `/icon.png`) are unaffected. (`/favicon.ico` was already 404 before this change too — no `favicon.ico` file exists, the app uses the `icon.png`/`apple-icon.png` file convention instead; not a regression.)
- [x] Custom 404 page renders an on-brand SVG illustration with a subtle animation (CSS or inline SVG `<animate>`, no new animation library) and a CTA back to the homepage.
- [x] Logged-out and logged-in users both see the same 404 page (it must not require auth to render). (`not-found.tsx` has no auth check; protected routes like `/dashboard`, `/u/:username` still correctly redirect to login — only truly unknown paths 404.)

---

## SEO-02: Expose the Playlist Calculator Before the Signup Wall — ✅ DONE (no code change needed)

**Priority:** High
**Dependencies:** None
**Status:** Done — turned out to be a false positive from the SXO audit, not a real gap. Confirmed via `curl` against the live production HTML: `aria-label="YouTube playlist URL"` and the "See how long" button are both present, unauthenticated, in `Hero` → `LandingPaste` (`apps/web/components/landing-paste.tsx`), which posts to the already-public `/api/playlists/preview`. PS-13 was already built correctly; nothing to ship here.

**Description**
The core utility — paste a playlist, see how long it'll take — is currently only reachable after signup. The SXO audit checked the top-10 SERP for this exact query cluster: ~90% of competing pages (playlistduration.com, ytplaylistlength.one, playlisttime.com, tubekit.app, etc.) give the result instantly with zero login. PS-13 in `TICKETS.md` already specifies this correctly ("anonymous visitor can paste a playlist link on the landing page and see the real estimate without an account") — this ticket is to confirm that's actually live on production, since the SXO audit found the deployed homepage does not expose it.

**Why it matters / growth impact**
This is the single highest-leverage fix in the whole audit. It's not just an SEO issue — it's losing signups. Every visitor who lands from search for "how long is this playlist" bounces at the signup wall because every single competitor gives them the answer for free. Exposing the calculator pre-signup turns the homepage into a genuinely rankable, linkable tool page (the thing that actually earns backlinks) instead of a locked marketing page, and it matches the existing PS-4/PS-13 product design intent — this should be a quick verification-and-ship, not new scope.

**Acceptance criteria**
- [x] A logged-out visitor can paste a playlist URL on the homepage and see video count, total runtime, and estimated finish date — no login required. (Confirmed live.)
- [x] Signing up afterward auto-carries the pasted playlist into the new account (per PS-13). (`signupHref` in `landing-paste.tsx` carries the URL through `callbackUrl=/playlists/new?url=...`.)
- [x] Verify this didn't regress after the current deploy — if PS-13 is already built, this ticket is just the production-parity check. (Confirmed: it's live and correct.)

---

## SEO-03: Fix Poor LCP — Remove Reveal-Gate From Near-Fold Sections — ✅ CODE DONE, ⏳ pending deploy + re-measure

**Priority:** High
**Dependencies:** None
**Status:** Code fix shipped: removed `ps-reveal` from the `Features` heading in `apps/web/components/landing/features.tsx` (it now renders at full opacity immediately; the phase cards below it keep their scroll-reveal). Build passes. Lighthouse re-run still needs the real deploy to measure against — can't validate LCP time against local `next build`/`next start` meaningfully (no CDN/edge latency), so that one criterion stays open until it's live on `peakstreak-web-seven.vercel.app` (or `peakstreak.app` post SEO-04).

**Description**
Lighthouse mobile LCP is 4.2s ("poor," threshold is 2.5s). Root cause: `apps/web/components/landing/features.tsx`'s heading is wrapped in the `Reveal` component (`apps/web/components/landing/reveal.tsx`), which renders at `opacity:0; transform: translateY(24px)` (`.ps-reveal` in `packages/ui/src/styles/globals.css:242-249`) until a client-side `IntersectionObserver` fires, then runs a 0.6s CSS transition. That gates visible paint behind JS hydration + IO callback + transition time — directly responsible for ~2.2s of the LCP delay. The hero section (`hero.tsx:5-9`) already solves this correctly with a CSS-only `ps-line-inner` approach, no opacity gate, no IntersectionObserver — Features just didn't inherit that pattern.

**Why it matters / growth impact**
LCP is a direct Google ranking signal and a direct conversion signal — a 4.2s wait before the page feels "loaded" on mobile is enough to lose impatient visitors before they ever see the pitch. This is also the cheapest fix in the whole report: copy a pattern that already exists correctly one component over, no new library, no redesign.

**Acceptance criteria**
- [x] Any `.ps-reveal`/`.ps-pop` section likely to be the LCP candidate (visible without scrolling on common viewports) renders visible immediately, matching the hero's existing pattern.
- [ ] Re-run Lighthouse mobile: LCP lands in the "good" range (≤2.5s, target 1.5–2s). **Pending deploy** — re-run `/seo page` or Lighthouse directly once this ships to production.
- [x] Below-the-fold reveal animations (anything that was never an LCP risk) can keep the fade-in — this fix is scoped to near-fold content only. (Only the one heading changed; the phase cards still use `.ps-reveal`.)

---

## SEO-04: Move to a Branded Custom Domain

**Priority:** High
**Dependencies:** None — already planned

**Description**
The site currently runs on `peakstreak-web-seven.vercel.app`, a Vercel preview-style subdomain. Rachit's already planning to switch to the proper `peakstreak.app` domain soon (per `ARCHITECTURE.md`/`DESIGN.md`, which already reference `peakstreak.app` for auth callbacks and email sending) — this ticket exists to track the SEO side of that cutover, not to propose it fresh.

**Why it matters / growth impact**
Any backlinks, social shares, or search authority built against the `.vercel.app` hostname don't automatically carry over to a new domain — they need 301 redirects set up at cutover time, or that work is wasted. Preview-style Vercel subdomains also read as lower-trust to users and are sometimes deprioritized by crawlers. Doing this before investing further in content/backlink work (SEO-07, SEO-08) avoids building authority on a throwaway hostname.

**Acceptance criteria**
- [ ] `peakstreak.app` is live and serves the production app.
- [ ] `peakstreak-web-seven.vercel.app` 301-redirects every path to the equivalent `peakstreak.app` path (not just the homepage).
- [ ] `sitemap.xml`, canonical tags, OG tags, and JSON-LD `url` fields all point at `peakstreak.app`, not the vercel.app host.
- [ ] Google Search Console (once set up) has the new domain verified and the old one's redirect confirmed.

---

## SEO-05: Add Privacy Policy, Terms, and Contact Pages — ✅ DONE

**Priority:** High
**Dependencies:** None
**Status:** Done. New `apps/web/app/privacy/page.tsx` and `apps/web/app/terms/page.tsx`, both reusing the existing blog `<Markdown>` renderer (no new styling code). Content is honest about what's actually implemented (checked against `lib/auth.ts`/`lib/db/schema.ts`) — no fabricated claims like a self-service delete button that doesn't exist. "Contact" routes to the existing `/feedback` form rather than inventing an unmonitored email address. Footer (`site-footer.tsx`) got a new "Legal" column linking both. Both pages confirmed public (200, unauthenticated) and statically prerendered.

**Description**
There is currently no privacy policy, terms of service, or contact page anywhere on the site — confirmed via direct checks on `/about`, `/features`, `/pricing`, `/faq` (all redirect, don't exist) and no `mailto:` link anywhere. The only real-person signal is GitHub/X links in the footer.

**Why it matters / growth impact**
This is the single biggest lever on the content audit's Trustworthiness score (60/100), and it's not just an SEO checkbox — PeakStreak requires signup/login and stores user data (watch progress, notes, email), so a missing privacy policy is a real trust and (eventually) legal gap, not a cosmetic one. Google's quality raters and AI answer engines both weight trust signals for any site handling accounts; right now there's nothing to point to.

**Acceptance criteria**
- [x] `/privacy` and `/terms` pages exist, linked from the footer on every page. (Verified: both return 200 unauthenticated; footer "Legal" column links both.)
- [x] A real contact method exists (email address or contact form), linked from the footer. (Routed to the existing `/feedback` form — already footer-linked — rather than a new unmonitored mailto.)
- [x] Privacy policy actually describes what's collected (email, watch progress, notes) — not boilerplate copied from an unrelated product. (Written against the actual schema/auth code, not generic legal filler.)

---

## SEO-06: Add Publish/Modified Dates to Blog Posts — ✅ DONE

**Priority:** High
**Dependencies:** None
**Status:** Done. `lib/blog.ts`'s `BlogPost` type and `rowToBlogPost` now carry `publishedAt`/`updatedAt` (already existed in the `blog_posts` table — pure wiring, no migration). `app/blog/[slug]/page.tsx` adds both fields to the `BlogPosting` JSON-LD and a visible `<time>` element in the post header. Verified live: JSON-LD shows real `datePublished`/`dateModified`, header shows "August 23, 2026" for a sampled post.

**Description**
No blog post has a visible publish date, and the `BlogPosting` JSON-LD schema omits both `datePublished` and `dateModified` on every post. The blog CMS (per `feature-tickets.md` BLOG-01) already stores `publishedAt` in the `blog_posts` table — this is wiring that existing field into the schema and the rendered page, not adding new data capture.

**Why it matters / growth impact**
Both the content audit and the GEO audit flagged this independently. Google and AI engines use freshness as a ranking/citation signal — an undated article is discounted even if the content is good, and the blog content here is genuinely strong (direct-answer structure, worked examples, technical specificity). This is a near-zero-effort fix since the data already exists in the DB; it's just not surfaced.

**Acceptance criteria**
- [x] Every blog post's `BlogPosting` JSON-LD includes `datePublished` (from `publishedAt`) and `dateModified` (from `updatedAt` if tracked, else same as published).
- [x] The rendered post page shows a visible "Published on [date]" line.
- [ ] Sitemap entries for blog posts get a matching `lastmod` (ties into SEO-11). **Deferred to SEO-11** — same data is now available (`post.publishedAt`), just needs wiring into `sitemap.ts` too.

---

## SEO-07: Build a Minimal Brand Footprint (YouTube Presence First)

**Priority:** High
**Dependencies:** SEO-04 (do this on the real domain, not the vercel.app one)

**Description**
PeakStreak has zero external brand signal right now: no Wikipedia mention, no detectable Reddit presence, and — most relevant given the product is YouTube-adjacent — no YouTube channel or video presence at all. The GEO audit flagged YouTube mentions as the single strongest AI-citation correlate available to this specific product (a YouTube tool with no YouTube presence is a missed on-brand channel). This isn't a dev ticket — it's a content/marketing action, but it's tracked here because it's the #1 thing capping the AI-citation score regardless of how good the on-page work gets.

**Why it matters / growth impact**
On-page citability (the blog) already scores well; the ceiling on AI-search visibility right now is pure authority, not content quality. A short demo video, a presence in a couple of relevant learning subreddits, and `sameAs` links from the `Organization` schema to real profiles would lift both the GEO score and genuine discoverability — this is the highest-ceiling, lowest-urgency item on the list (ongoing, not a one-time fix).

**Acceptance criteria**
- [ ] At least one YouTube video exists demonstrating the product (even a short screen-recording demo).
- [ ] `Organization` JSON-LD gets a `sameAs` array once real social/YouTube profiles exist — never fabricate placeholder links.
- [ ] Revisit the GEO audit's Authority score after 60–90 days of this effort to see if it moved.

---

## SEO-08: Expand Homepage Content Depth — ✅ DONE

**Priority:** High
**Dependencies:** SEO-02 (the exposed calculator should anchor this content, not compete with it)
**Status:** Done. New `apps/web/components/landing/faq.tsx` — 7 real Q&As (YouTube account access, playback speed, streak freezes, pricing, unavailable videos, notes, large playlists), reusing the existing `Accordion` primitive. Added `keepMounted` to the Accordion root so answers stay in the DOM even when collapsed — the first build had them rendering only after client hydration, which would have made the new content invisible to non-JS-executing crawlers and defeated the point of the ticket. Verified: homepage visible word count (stripping `<script>` tags, not just visible-on-load) went from 279 to 531.

**Description**
The homepage is 182 words of main content — well under the ~500-word floor the content audit uses for homepage topical coverage. It carries the core brand/product keyword but has no how-it-works depth, no FAQ, no feature detail. The blog has the depth; the page that actually ranks for the brand term doesn't.

**Why it matters / growth impact**
A visitor who lands on the homepage from a branded or near-branded search gets a thin page even though the product has real depth to show (streak mechanics, finish-date math, notes, freeze logic). This also directly supports SEO-02: once the calculator is visible, the surrounding content (how it works, FAQ on playback speed / finish-date math) gives both users and crawlers something to anchor to.

**Acceptance criteria**
- [x] Homepage main content reaches roughly 500+ words without padding — a how-it-works section (paste → estimate → streak → finish) plus an FAQ block covering things like "what if I watch at 1.5x/2x speed." (531 words; how-it-works already existed via `Features`, FAQ is new.)
- [x] FAQ content is written for real user questions, not keyword-stuffed filler. (Each answer ties to a real, specific product mechanic — YouTube scope, speed adjuster, freeze logic, pagination — not generic filler.)
- [x] Page still loads fast and the primary CTA (the calculator) stays above the fold — new content goes below it, doesn't bury it. (FAQ placed after `Testimonials`, right before the closing CTA — hero/calculator untouched.)

---

## Medium Priority

## SEO-09: Fix Schema — Category, WebSite/WebPage, and FAQPage — ✅ CODE DONE, ⏳ Rich Results Test pending deploy

**Priority:** Medium
**Dependencies:** SEO-08 (FAQPage markup needs the FAQ content to exist first)
**Status:** Done. `applicationCategory` → `UtilityApplication` in `app/page.tsx`. Added `WebSite`/`WebPage` nodes linked via `@id` to `Organization`. Blog posts now get `FAQPage` schema via a new `extractFaq()` parser in `lib/blog.ts` (pure function, unit-tested in `tests/blog-faq.test.ts` — the FAQ sections across all published posts follow one consistent markdown pattern, confirmed against live content before writing the parser). The homepage's own new FAQ (SEO-08) also got `FAQPage` schema, generated from the same `FAQS` array the visible accordion renders — single source of truth, can't drift. Verified live: `applicationCategory`, `WebSite`, `WebPage`, and both `FAQPage` blocks all confirmed present in rendered HTML.

**Description**
Three schema issues, all low-effort:
1. `SoftwareApplication.applicationCategory` is set to `EducationalApplication` — doesn't match the product (a watch-time/progress tracker, not educational content). Should be `UtilityApplication`.
2. No `WebSite`/`WebPage` node exists, so there's no page-level entity tying into the `Organization`/`SoftwareApplication` graph (no sitelinks-searchbox eligibility either).
3. Blog posts render a visible FAQ section with no `FAQPage` schema wrapping it.

**Why it matters / growth impact**
These were each flagged independently by the schema, GEO, and content audits — same three fixes keep showing up because they genuinely compound. Wrong category can affect rich-result eligibility; missing `WebPage` is a structural gap in the knowledge graph; unmarked FAQ content is a direct, nearly-free AI-citation miss since the content already exists on the page. Note: per current Google policy, do not expect new `FAQPage` markup to produce a Google SERP rich result (that feature was retired May 2026) — the value here is AI-engine citability, not a Google SERP feature.

**Acceptance criteria**
- [x] `applicationCategory` changed to `UtilityApplication`.
- [x] `WebSite` and `WebPage` nodes added to the homepage's `@graph`, linked via `@id` to the existing `Organization`.
- [x] Every blog post's visible FAQ section gets matching `FAQPage`/`Question`/`Answer` JSON-LD.
- [ ] Validate all JSON-LD with Google's Rich Results Test after the change — zero errors. **Pending deploy** — needs a public URL to run against.

---

## SEO-10: Add Missing Security Headers — ✅ DONE

**Priority:** Medium
**Dependencies:** None
**Status:** Done. Added a `headers()` function in `next.config.ts` with a CSP scoped to what the app actually loads (YouTube IFrame Player API + its thumbnail hosts), plus `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy`. Kept `'unsafe-inline'`/`'unsafe-eval'` in script-src rather than building out nonce plumbing — the app ships inline JSON-LD on most pages and a strict nonce-based CSP is a bigger change than this ticket's scope. Verified live: all four headers present on `/`; `/login` and `/` both still return 200 under the new CSP; full test suite (169 tests) still green.

**Description**
The homepage response is missing six standard security headers: `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` (HSTS is already present and correct). None of these are direct ranking factors, but their absence allows clickjacking (no `X-Frame-Options`/CSP `frame-ancestors`) and is flagged by security-aware crawlers and browsers.

**Why it matters / growth impact**
Low SEO impact, real security impact — this is a defensive fix, not a growth lever. Worth bundling into the same deploy as other header/config changes (e.g. the middleware fix in SEO-01) rather than its own release.

**Acceptance criteria**
- [x] `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` (or CSP `frame-ancestors`), and `Referrer-Policy` all present on every response. (Verified via `curl -I` against a local production build.)
- [ ] No existing functionality (YouTube IFrame embed, OAuth redirects) breaks under the new CSP. **Partially verified**: `/login` loads fine (200) and `www.youtube.com`/`s.ytimg.com` are explicitly allowed in script-src/frame-src, matching the exact domains `components/watch-view.tsx` loads. Couldn't exercise the actual watch view end-to-end (needs a logged-in session with an enrolled playlist) — worth a manual click-through after this deploys.

---

## SEO-11: Clean Up the Sitemap — ✅ DONE

**Priority:** Medium
**Dependencies:** SEO-06 (reuses the same `publishedAt`/`updatedAt` data for `lastmod`)
**Status:** Done. Blog post entries use real `updatedAt`. The `/blog` index entry's `lastModified` is derived from the newest post's `updatedAt` (a real signal — the index's actual content changes whenever any post does) rather than invented. `/` and `/feedback` deliberately have **no** `lastModified` — there's no tracked content-change timestamp for static JSX pages anywhere in this app, and the ticket's own rule is not to fake one. `/login`/`/signup` removed. Verified live: sitemap XML has real `lastmod` timestamps on posts and the blog index, no login/signup URLs.

**Description**
Two issues in `apps/web/app/sitemap.ts`: (1) every URL is missing `lastmod` entirely — the generator sets `changeFrequency`/`priority` but never `lastModified`; (2) `/login` and `/signup` are included in the sitemap even though they're non-indexable-intent pages.

**Why it matters / growth impact**
`lastmod` is a real crawl-priority signal Google still uses; `priority`/`changefreq` are both dead weight Google has ignored since 2023 (can be dropped, not harmful either way). Removing `/login`/`/signup` is a small crawl-budget cleanup, not urgent on its own, but trivial to bundle with the `lastmod` fix since it's the same file.

**Acceptance criteria**
- [x] Every sitemap entry has a real `lastModified` value where one genuinely exists (post dates from the DB for blog posts; the blog index derives from the newest post). `/` and `/feedback` intentionally omit it rather than fake a "deploy time" the app doesn't actually track — see Status note.
- [x] `/login` and `/signup` removed from the sitemap.
- [x] Sitemap still validates (well-formed XML, reachable, declared correctly in `robots.txt`). (Verified live, `robots.txt` reference untouched.)

---

## SEO-12: Reduce Unused JS and Critical-Path CSS — ✅ PARTIAL (JS done, CSS not touched)

**Priority:** Medium
**Dependencies:** None
**Status:** Partial. This Next.js build uses Turbopack, which doesn't produce the classic webpack stats a bundle-analyzer plugin needs — couldn't run one literally as written. Went with source-level evidence instead: GSAP (+ its `ScrollTrigger` plugin) was statically imported at the top of `components/landing/ambient.tsx` and `components/landing/plan-meter.tsx`, both rendered directly in the homepage's `Hero`, matching the audit's own guess ("likely an animation library"). Converted both to dynamic `import("gsap")` inside their effects instead of a static top-level import — all markup still renders via SSR exactly as before (zero CLS/content risk), but GSAP's bytes are no longer in the initial script list. Verified live: no `gsap` script tag in the homepage's initial HTML anymore, demo card content (`Neural Networks: Zero to Hero`) still renders. **Did not touch** the 17KB critical-path CSS chunk — that needs a real Lighthouse trace against a live deploy to even identify, not something fixable from source inspection alone.

**Description**
Two findings from the performance audit: (1) ~49KB of unused JavaScript across two chunks, plus ~14KB of unnecessary legacy/polyfill code; (2) a single 17KB CSS chunk that blocks render for ~1.48s in the critical path, with no preconnect opportunity since it's same-origin.

**Why it matters / growth impact**
Secondary to the LCP fix in SEO-03, but it compounds on low-end mobile devices — unused JS adds parse/compile cost even after the LCP-specific fix lands. Worth a bundle-analyzer pass to find what's actually in those chunks (the landing page likely ships code — e.g. an animation library — to routes that don't need it).

**Acceptance criteria**
- [ ] Run `next build` with a bundle analyzer; identify and code-split/lazy-load whatever's in the two flagged chunks. **Couldn't run literally** (Turbopack, no webpack stats) — used source inspection instead; see Status note for what was actually found and fixed.
- [ ] Re-run Lighthouse: unused-JavaScript and legacy-JavaScript audits both show meaningfully reduced byte counts. **Pending deploy** — needs a live URL to measure against.
- [x] No functional regression on the pages that previously used that code. (Full test suite — 169 tests — still green; demo card markup unchanged and verified present in SSR output.)

---

## SEO-13: Named Author Identity on Blog Posts — ✅ DONE

**Priority:** Medium
**Dependencies:** None
**Status:** Done, bundled into the same `app/blog/[slug]/page.tsx` edit as SEO-09 since it's the same `author` field. `BlogPosting.author` is now a `Person` node ("Rachit Singh") with `sameAs` linking the existing footer GitHub/X profiles. Added a visible "Written by Rachit Singh, builder of PeakStreak" byline under the post header, linking to GitHub. Verified live: both the schema and the visible byline confirmed present.

**Description**
Every blog post's `author` field in `BlogPosting` schema is the `Organization` ("PeakStreak"), not a named person — even though a real person already fronts the project visibly in the footer (GitHub, X links).

**Why it matters / growth impact**
Named authorship with a short bio is a stronger E-E-A-T (Experience/Expertise) signal than an org-only byline, and the raw material already exists (the footer links), so this is mostly wiring, not new content creation.

**Acceptance criteria**
- [x] `BlogPosting.author` becomes a `Person` node (name, matching the real footer identity) with `sameAs` linking to the existing GitHub/X profiles.
- [x] A short author bio appears somewhere reachable from the post (even a simple byline linking to the footer profiles is enough for v1).

---

## Low Priority

## SEO-14: Mobile Touch Target and Placeholder Fixes

**Priority:** Low
**Dependencies:** None

**Description**
Two small visual findings: the CTA button and playlist input are 44px tall (`h-11`), 4px under the commonly-cited 48px touch-target guideline; and the input placeholder text truncates on 375px-wide screens ("Paste a YouTube playlist lir…") — cosmetic only since the `aria-label` already carries the full text for screen readers.

**Why it matters / growth impact**
Minor UX polish, not a ranking or conversion-critical issue — low risk of mis-taps given surrounding spacing, and the truncation has no accessibility impact. Bundle with any other small frontend pass rather than shipping alone.

**Acceptance criteria**
- [ ] CTA button and input reach 48px height (`h-12` or equivalent).
- [ ] Placeholder text either shortens or the input widens slightly so it doesn't visibly truncate at 375px width.

---

## SEO-15: Optional Agent/Crawler Discovery Files

**Priority:** Low
**Dependencies:** SEO-01 (needs the soft-404 fix first, since Lighthouse's agentic audits currently can't tell these paths from the catch-all login page)

**Description**
A handful of optional discovery files all currently 404: `llms.txt`, `theme-color` meta tag, an `indexnow.txt` key file for faster Bing/Yandex pickup on new blog posts. None are ratified standards or confirmed to be consumed by major search/AI engines — these are "nice to have once the real fixes are done," not gaps.

**Why it matters / growth impact**
Lowest-certainty, lowest-urgency items in the whole audit. `llms.txt` and IndexNow cost almost nothing to add and might help marginally with crawl speed/discovery; `theme-color` is purely cosmetic (mobile browser chrome color). Don't prioritize over anything above.

**Acceptance criteria**
- [ ] `theme-color` meta tag added (trivial, cosmetic).
- [ ] `indexnow.txt` key file added and wired to fire on new blog post publish (optional, speeds up Bing/Yandex indexing only).
- [ ] `llms.txt` added only if there's spare time — skip without guilt otherwise.

---

## SEO-16: Backlink-Building Plan

**Priority:** Medium
**Dependencies:** SEO-04 (do this on `peakstreak.app`, not the vercel.app host — links built on the throwaway domain don't carry over)

**Description**
The backlink audit ran at the free tier (Common Crawl only — no Moz/Bing/DataForSEO keys configured) and found zero referring domains. That's expected for a brand-new `.vercel.app` subdomain, not a red flag — but "no data" isn't the same as "no plan." This ticket is the actual plan: get visibility into what little backlink data exists for free, then do a small, concrete set of launch-style link-building actions rather than waiting passively for links to show up.

**Plan (in order):**
1. **Get real visibility first.** Sign up for a free Moz API key (2,500 rows/month, no cost) and a free Bing Webmaster Tools key — run `/seo backlinks setup`. This turns the audit from Tier 0 (Common Crawl only) to Tier 1 and gives actual DA/PA and referring-domain tracking going forward, so future audits aren't blind.
2. **Launch-list submissions** (one-time, high ROI for a new product): Product Hunt, Hacker News ("Show HN"), Indie Hackers, AlternativeTo, and any "best tools for YouTube/online learning" directory or roundup list. These are the fastest, cheapest real backlinks a brand-new product can get.
3. **Tie into SEO-07's brand footprint.** A YouTube demo video description, Reddit posts in relevant learning subreddits, and the GitHub repo's README/topics page are all backlink sources, not just brand-mention sources — don't treat them as separate work.
4. **Register with Google Search Console and Bing Webmaster Tools** for the real domain once SEO-04 ships, so indexing and backlink data start accumulating from day one on the domain that matters.

**Why it matters / growth impact**
Backlinks are one of the strongest off-page ranking signals there is, and right now PeakStreak has none and no tracking for when it does get any. A brand-new product has a short window where "just launched" link-building (Product Hunt, HN, directories) is unusually effective — waiting until the domain switch is "later" to think about this wastes that window. This is cheap: free API keys, free submissions, no paid tools required.

**Acceptance criteria**
- [ ] Moz and Bing Webmaster free API keys configured (`/seo backlinks setup` reports Tier 1+, not Tier 0).
- [ ] Submitted to at least Product Hunt and one relevant tool directory.
- [ ] Google Search Console and Bing Webmaster Tools both verified for `peakstreak.app` once SEO-04 ships.
- [ ] Re-run `/seo backlinks` 60–90 days after launch-list submissions to confirm referring domains are actually accumulating, not just assumed.

---

## Suggested Build Order

```
SEO-01 → SEO-02 → SEO-03 → SEO-05 → SEO-06 → SEO-08
   (fix the bugs and gaps that are actively costing signups/trust/speed)
SEO-04 (domain cutover, already planned — sequence whenever Rachit ships it)
SEO-07 + SEO-16 (ongoing brand-building + backlink plan, do in parallel, no blocking dependency except the domain)
SEO-09 → SEO-11 → SEO-13
   (schema/content cleanup, bundle into one PR where possible)
SEO-10 → SEO-12
   (security headers + perf cleanup, bundle with other deploys)
SEO-14 → SEO-15
   (polish, whenever there's spare cycles)
```
