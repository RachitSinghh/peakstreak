import "./env-bootstrap"

import { eq } from "drizzle-orm"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { db, schema } from "@/lib/db"
import { getVideoChapters, parseChapters } from "@/lib/youtube/chapters"
import { resetDb } from "./helpers"

const DESCRIPTION = `Learn Python in one go.

⌨️ (0:00) Introduction
⌨️ (1:30) Variables
⌨️ (1:02:05) Functions
Follow me: https://x.com/creator`

describe("parseChapters", () => {
  it("reads leading timestamps in brackets, plain or with hours", () => {
    expect(parseChapters(DESCRIPTION, 7200)).toEqual([
      { start: 0, title: "Introduction" },
      { start: 90, title: "Variables" },
      { start: 3725, title: "Functions" },
    ])
  })

  it("reads trailing timestamps and dash separators", () => {
    const text = "Intro - 0:00\nSetup - 2:10\nLoops - 5:45"
    expect(parseChapters(text, 600).map((c) => c.title)).toEqual(["Intro", "Setup", "Loops"])
  })

  it("ignores timestamps in the middle of a sentence", () => {
    expect(parseChapters("at 1:00 he says hi\nat 2:00 he leaves\nat 3:00 end", 600)).toEqual([])
  })

  it("needs at least three chapters", () => {
    expect(parseChapters("0:00 Intro\n1:00 Outro", 600)).toEqual([])
  })

  it("drops out-of-order and past-the-end timestamps", () => {
    const text = "0:00 A\n2:00 B\n1:00 C\n3:00 D\n99:00 E"
    expect(parseChapters(text, 600).map((c) => c.title)).toEqual(["A", "B", "D"])
  })
})

describe("getVideoChapters", () => {
  beforeEach(resetDb)
  afterEach(() => vi.unstubAllGlobals())

  async function seedVideo() {
    const [video] = await db
      .insert(schema.videos)
      .values({ youtubeVideoId: "vidchap1", title: "T", durationSeconds: 7200 })
      .returning()
    return video!
  }

  function stubApi(reply: { description?: string; comments?: string[] | "disabled" }) {
    const fetchMock = vi.fn(async (url: URL | string) => {
      const path = new URL(String(url)).pathname
      if (path.endsWith("/commentThreads")) {
        if (reply.comments === "disabled") {
          return new Response(JSON.stringify({ error: { message: "The video has disabled comments.", errors: [{ reason: "commentsDisabled" }] } }), { status: 403 })
        }
        const items = (reply.comments ?? []).map((text) => ({
          snippet: { topLevelComment: { snippet: { textDisplay: text } } },
        }))
        return new Response(JSON.stringify({ items }))
      }
      return new Response(JSON.stringify({ items: [{ snippet: { description: reply.description ?? "" } }] }))
    })
    vi.stubGlobal("fetch", fetchMock)
    return fetchMock
  }

  it("uses the description and stores it so the next call makes no request", async () => {
    const video = await seedVideo()
    const fetchMock = stubApi({ description: DESCRIPTION })
    expect(await getVideoChapters(video.id)).toHaveLength(3)
    const calls = fetchMock.mock.calls.length
    expect(await getVideoChapters(video.id)).toHaveLength(3)
    expect(fetchMock.mock.calls.length).toBe(calls)
  })

  it("falls back to the first comment that holds a timestamp list", async () => {
    const video = await seedVideo()
    stubApi({
      description: "no chapters here",
      comments: ["great video", "0:00 Start\n1:00 Middle\n2:00 End", "0:00 x\n1:00 y\n2:00 z"],
    })
    expect((await getVideoChapters(video.id)).map((c) => c.title)).toEqual(["Start", "Middle", "End"])
  })

  it("stores an empty list when there are none, and survives disabled comments", async () => {
    const video = await seedVideo()
    stubApi({ description: "nothing", comments: "disabled" })
    expect(await getVideoChapters(video.id)).toEqual([])
    const row = await db.query.videos.findFirst({ where: eq(schema.videos.id, video.id) })
    expect(row?.chapters).toEqual([])
  })

  it("does not store anything when the description fetch fails", async () => {
    const video = await seedVideo()
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })))
    expect(await getVideoChapters(video.id)).toEqual([])
    const row = await db.query.videos.findFirst({ where: eq(schema.videos.id, video.id) })
    expect(row?.chapters).toBeNull()
  })
})
