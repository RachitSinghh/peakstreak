import "./env-bootstrap"
process.env.TINYURL_API_TOKEN = "test-token"

import { afterEach, describe, expect, it, vi } from "vitest"

import { shortenUrl } from "@/lib/tinyurl"

const longUrl = "https://peakstreak.example/p/master-apis"

function stubFetch(impl: () => Promise<unknown>) {
  const fetchMock = vi.fn((_url: string, _init: RequestInit) => impl())
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

afterEach(() => vi.unstubAllGlobals())

describe("shortenUrl", () => {
  it("returns the tiny_url and sends the bearer token", async () => {
    const fetchMock = stubFetch(async () =>
      Response.json({ data: { tiny_url: "https://tinyurl.com/abc123" } }),
    )
    expect(await shortenUrl(longUrl)).toBe("https://tinyurl.com/abc123")
    const init = fetchMock.mock.calls[0]![1] as RequestInit
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-token")
  })

  it("returns null on an error response", async () => {
    stubFetch(async () => new Response("{}", { status: 422 }))
    expect(await shortenUrl(longUrl)).toBeNull()
  })

  it("returns null when the request throws", async () => {
    stubFetch(async () => {
      throw new Error("network down")
    })
    expect(await shortenUrl(longUrl)).toBeNull()
  })

  it("skips localhost without calling the API", async () => {
    const fetchMock = stubFetch(async () => Response.json({}))
    expect(await shortenUrl("http://localhost:3000/p/x")).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
