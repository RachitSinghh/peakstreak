import { env } from "@/lib/env"

export async function shortenUrl(url: string): Promise<string | null> {
  const token = env().TINYURL_API_TOKEN
  if (!token || new URL(url).hostname === "localhost") return null
  try {
    const res = await fetch("https://api.tinyurl.com/create", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return null
    const json = (await res.json()) as { data?: { tiny_url?: string } }
    return json.data?.tiny_url ?? null
  } catch {
    return null
  }
}
