import "./env-bootstrap"

import { afterEach, describe, expect, it, vi } from "vitest"

import { extractCandidateLinks, selectImportantLinks } from "@/lib/youtube/links"

const DESCRIPTION = `In this video we build a REST API.

Source code: https://github.com/acme/rest-api
Docs:
https://expressjs.com/en/guide/routing.html.
Watch part 1 → https://www.youtube.com/watch?v=abc123

Follow me:
https://instagram.com/creator
https://x.com/creator
https://www.youtube.com/@creator?sub_confirmation=1
Support: https://patreon.com/creator
My mic: https://amzn.to/xyz
https://github.com/acme/rest-api`

describe("extractCandidateLinks", () => {
  it("drops socials, subscribe, donation and affiliate links and labels the rest", () => {
    expect(extractCandidateLinks(DESCRIPTION)).toEqual([
      { url: "https://github.com/acme/rest-api", label: "Source code" },
      { url: "https://expressjs.com/en/guide/routing.html", label: "Docs" },
      { url: "https://www.youtube.com/watch?v=abc123", label: "Watch part 1" },
    ])
  })

  it("falls back to the hostname when no label text exists", () => {
    expect(extractCandidateLinks("https://www.example.com/page")).toEqual([
      { url: "https://www.example.com/page", label: "example.com" },
    ])
  })
})

function stubGroqReply(content: string, status = 200) {
  const fetchMock = vi.fn(async () =>
    new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status }),
  )
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

const manyLinks = Array.from({ length: 7 }, (_, i) => `Resource ${i}: https://site${i}.dev`).join("\n")

describe("selectImportantLinks", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("skips Groq when the rule filter leaves 5 links or fewer", async () => {
    const fetchMock = stubGroqReply('{"keep":[0]}')
    const result = await selectImportantLinks(DESCRIPTION)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(result.links).toHaveLength(3)
    expect(result.final).toBe(true)
  })

  it("asks Groq when more than 5 links survive and keeps only valid indices", async () => {
    const fetchMock = stubGroqReply('{"keep":[2,0,2,99,"x"]}')
    const result = await selectImportantLinks(manyLinks)
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(result).toEqual({
      links: [
        { url: "https://site2.dev/", label: "Resource 2" },
        { url: "https://site0.dev/", label: "Resource 0" },
      ],
      final: true,
    })
  })

  it("falls back to rule-filtered links without saving when Groq fails", async () => {
    stubGroqReply("rate limited", 429)
    const result = await selectImportantLinks(manyLinks)
    expect(result.links).toHaveLength(7)
    expect(result.final).toBe(false)
  })
})
