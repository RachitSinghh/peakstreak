import { desc, eq, sql } from "drizzle-orm"

import { db, schema } from "@/lib/db"

// DB-backed blog. Posts live in the blog_posts table, edited at /admin/blog.
// Body is Markdown rendered by components/blog/markdown.tsx. Public reads are
// published-only; the admin surface (lib/admin-blog.ts) sees all statuses.

export type BlogFrontmatter = {
  title: string
  description: string
  slug: string
  targetKeyword?: string
  secondaryKeywords?: string[]
  intent?: "informational" | "transactional" | "commercial"
  status?: "draft" | "published"
  order?: number
}

export type BlogPost = {
  slug: string
  frontmatter: BlogFrontmatter
  content: string
  readingMinutes: number
  publishedAt: Date | null
  updatedAt: Date
}

export type BlogPostRow = typeof schema.blogPosts.$inferSelect

export function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 220))
}

// Strips the markdown syntax posts use inside FAQ answers (bold, links) down
// to plain text, since schema.org Answer.text should be plain text.
function stripMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
}

// SEO-09: posts write their FAQ as a consistent "## Frequently asked
// questions" section followed by blank-line-separated "**Question?**\nAnswer"
// blocks (confirmed against every published post). Parses that structure
// directly rather than requiring a separate structured-FAQ field.
export function extractFaq(markdown: string): { question: string; answer: string }[] {
  const heading = markdown.match(/^##\s*frequently asked questions\s*$/im)
  if (!heading) return []

  const afterHeading = markdown.slice(markdown.indexOf(heading[0]) + heading[0].length)
  const sectionEnd = afterHeading.search(/\n##\s|\n---\s*(\n|$)/)
  const section = sectionEnd === -1 ? afterHeading : afterHeading.slice(0, sectionEnd)

  return section
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => block.match(/^\*\*(.+?)\*\*\s*\n([\s\S]+)$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map((m) => ({ question: stripMarkdown(m[1]!), answer: stripMarkdown(m[2]!) }))
}

// Pure row → BlogPost mapping so pages and the editor preview agree on shape.
export function rowToBlogPost(row: BlogPostRow): BlogPost {
  return {
    slug: row.slug,
    frontmatter: {
      title: row.title,
      description: row.description,
      slug: row.slug,
      targetKeyword: row.targetKeyword ?? undefined,
      secondaryKeywords: (row.secondaryKeywords as string[]) ?? [],
      intent: row.intent ?? undefined,
      status: row.status,
      order: row.order ?? undefined,
    },
    content: row.content,
    readingMinutes: estimateReadingMinutes(row.content),
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
  }
}

// Published posts for the public site: by `order` (nulls last), then newest.
export async function getAllPosts(): Promise<BlogPost[]> {
  const rows = await db
    .select()
    .from(schema.blogPosts)
    .where(eq(schema.blogPosts.status, "published"))
    .orderBy(sql`${schema.blogPosts.order} asc nulls last`, desc(schema.blogPosts.publishedAt))
  return rows.map(rowToBlogPost)
}

export async function getPost(slug: string): Promise<BlogPost | null> {
  const row = await db.query.blogPosts.findFirst({
    where: (p, { and }) => and(eq(p.slug, slug), eq(p.status, "published")),
  })
  return row ? rowToBlogPost(row) : null
}
