import type { MetadataRoute } from "next"

import { getAllPosts } from "@/lib/blog"

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"

// Only the publicly-reachable, indexable pages. Everything else lives behind
// auth (see proxy.ts) and is disallowed in robots.ts.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const allPosts = await getAllPosts()
  const posts: MetadataRoute.Sitemap = allPosts.map((post) => ({
    url: `${APP_URL}/blog/${post.slug}`,
    lastModified: post.updatedAt,
    changeFrequency: "monthly",
    priority: 0.7,
  }))

  // Real signal, not a faked date: the blog index's actual content changes
  // whenever any post does, so its lastModified is the newest post update.
  const latestPostUpdate = allPosts.reduce<Date | undefined>(
    (latest, p) => (!latest || p.updatedAt > latest ? p.updatedAt : latest),
    undefined,
  )

  return [
    // SEO-11: "/" and "/feedback" have no tracked content-change timestamp
    // anywhere (no CMS versioning for static JSX) — omitting lastModified
    // here rather than inventing one, per the ticket's own "don't fake
    // per-page dates" rule. /login and /signup removed: non-indexable intent.
    { url: `${APP_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${APP_URL}/blog`, lastModified: latestPostUpdate, changeFrequency: "weekly", priority: 0.8 },
    ...posts,
    { url: `${APP_URL}/feedback`, changeFrequency: "monthly", priority: 0.3 },
  ]
}
