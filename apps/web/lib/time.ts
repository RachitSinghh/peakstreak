/** Formats seconds as "m:ss", or "h:mm:ss" once it crosses an hour. */
export function formatClock(
  totalSeconds: number,
  { padMinutes = false }: { padMinutes?: boolean } = {},
): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const mm = h > 0 || padMinutes ? String(m).padStart(2, "0") : String(m)
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(s % 60).padStart(2, "0")}`
}
