import { eq } from "drizzle-orm"

import { db, schema } from "@/lib/db"
import { env } from "@/lib/env"
import { fetchVideoDescription } from "./client"

export interface VideoLink {
  url: string
  label: string
}

const URL_REGEX = /(https?:\/\/[^\s<>"')\]]+|www\.[^\s<>"')\]]+)/gi
const MAX_RULE_LINKS = 5
const MAX_LABEL_LENGTH = 80

const JUNK_HOSTS = [
  "instagram.com",
  "facebook.com",
  "fb.com",
  "fb.me",
  "twitter.com",
  "x.com",
  "tiktok.com",
  "threads.net",
  "snapchat.com",
  "pinterest.com",
  "linkedin.com",
  "twitch.tv",
  "discord.gg",
  "discord.com",
  "t.me",
  "telegram.me",
  "patreon.com",
  "buymeacoffee.com",
  "ko-fi.com",
  "linktr.ee",
  "bit.ly",
  "amzn.to",
  "teespring.com",
  "spreadshirt.com",
]

function bareHost(url: URL): string {
  return url.hostname.replace(/^www\./, "")
}

function isJunk(url: URL): boolean {
  const host = bareHost(url)
  if (JUNK_HOSTS.some((junk) => host === junk || host.endsWith(`.${junk}`))) return true
  if (/(^|\.)amazon\./.test(host) || host.includes("merch")) return true
  if (host === "youtube.com" || host === "m.youtube.com") {
    return url.pathname !== "/watch" || url.searchParams.has("sub_confirmation")
  }
  return false
}

function parseHttpUrl(raw: string): URL | null {
  const trimmed = raw.replace(/[.,!?;:'")\]]+$/, "")
  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`)
    return url.protocol === "https:" || url.protocol === "http:" ? url : null
  } catch {
    return null
  }
}

function tidyLabel(text: string): string {
  return text
    .replace(URL_REGEX, " ")
    .replace(/^[\s\p{P}\p{S}]+/u, "")
    .replace(/[\s:\-–—|•>→►▶»]+$/u, "")
    .slice(0, MAX_LABEL_LENGTH)
}

export function extractCandidateLinks(description: string): VideoLink[] {
  const links: VideoLink[] = []
  const seen = new Set<string>()
  let lineAbove = ""
  for (const rawLine of description.split("\n")) {
    const line = rawLine.trim()
    const matches = line.match(URL_REGEX) ?? []
    for (const match of matches) {
      const url = parseHttpUrl(match)
      if (!url || isJunk(url) || seen.has(url.href)) continue
      seen.add(url.href)
      links.push({
        url: url.href,
        label: tidyLabel(line) || tidyLabel(lineAbove) || bareHost(url),
      })
    }
    if (line) lineAbove = matches.length ? "" : line
  }
  return links
}

const GROQ_SYSTEM_PROMPT = `You pick links from a YouTube video description that a learner watching the video needs: resources, code, docs, articles, tools or other videos the creator refers to. Skip sponsors, affiliate links, gear lists, socials, merch and donation links. Reply with JSON only: {"keep": [numbers]} using the numbers from the Links list, at most 8.`

async function askGroqToPick(description: string, candidates: VideoLink[]): Promise<VideoLink[]> {
  const { GROQ_API_KEY, GROQ_MODEL } = env()
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${GROQ_API_KEY}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: GROQ_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Description:\n${description.slice(0, 6000)}\n\nLinks:\n${candidates
            .map((link, i) => `${i}. ${link.label} - ${link.url}`)
            .join("\n")}`,
        },
      ],
    }),
  })
  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`)
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
  const keep = (JSON.parse(data.choices?.[0]?.message?.content ?? "{}") as { keep?: unknown }).keep
  if (!Array.isArray(keep)) throw new Error("Groq reply had no keep list")
  return [...new Set(keep)]
    .filter((i): i is number => Number.isInteger(i) && i >= 0 && i < candidates.length)
    .map((i) => candidates[i]!)
}

export async function selectImportantLinks(
  description: string,
): Promise<{ links: VideoLink[]; final: boolean }> {
  const candidates = extractCandidateLinks(description)
  if (candidates.length <= MAX_RULE_LINKS || !env().GROQ_API_KEY) {
    return { links: candidates, final: true }
  }
  try {
    return { links: await askGroqToPick(description, candidates), final: true }
  } catch (error) {
    console.warn("[links] Groq pick failed, showing rule-filtered links", error)
    return { links: candidates, final: false }
  }
}

export async function getVideoLinks(videoId: string): Promise<VideoLink[]> {
  const video = await db.query.videos.findFirst({
    where: eq(schema.videos.id, videoId),
    columns: { youtubeVideoId: true, links: true },
  })
  if (!video) return []
  if (video.links) return video.links

  let description: string | null
  try {
    description = await fetchVideoDescription(video.youtubeVideoId)
  } catch (error) {
    console.warn(`[links] description fetch failed for ${video.youtubeVideoId}`, error)
    return []
  }

  const { links, final } = await selectImportantLinks(description ?? "")
  if (final) await db.update(schema.videos).set({ links }).where(eq(schema.videos.id, videoId))
  return links
}
