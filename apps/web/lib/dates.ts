/**
 * Timezone/day-boundary helpers. The product-wide rule (ARCHITECTURE §6):
 * timestamps are stored in UTC; a user's *local calendar date* is computed
 * at write time from their IANA timezone and persisted as a plain date
 * string. These helpers are pure and side-effect free.
 *
 * A "date string" here is always YYYY-MM-DD.
 */

/** The user's local calendar date for a given instant. */
export function localDateString(instant: Date, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant)
}

/** The user's local hour (0-23) for a given instant — reminder windowing. */
export function localHour(instant: Date, timeZone: string): number {
  // `hour12: false` conflicts with `hourCycle` and overrides it — on some ICU
  // builds it resolves to a 1–24 cycle, so midnight formats as "24" (seen on
  // the CI runner but not locally). Use only hourCycle "h23", and normalize
  // with % 24 as a belt-and-suspenders guard against that ICU quirk.
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      hourCycle: "h23",
    }).format(instant),
  )
  return hour % 24
}

function toUtcMs(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number)
  return Date.UTC(y!, m! - 1, d!)
}

function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

export function addDays(dateStr: string, days: number): string {
  return fromUtcMs(toUtcMs(dateStr) + days * 86400000)
}

/** b - a in whole days. Positive when b is after a. */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtcMs(b) - toUtcMs(a)) / 86400000)
}

/** ISO day of week: 1 = Monday … 7 = Sunday. */
export function isoDayOfWeek(dateStr: string): number {
  const day = new Date(toUtcMs(dateStr)).getUTCDay()
  return day === 0 ? 7 : day
}

/**
 * The Monday starting the calendar week containing this date.
 * Used as the key for the weekly streak-freeze allowance.
 */
export function weekStart(dateStr: string): string {
  return addDays(dateStr, 1 - isoDayOfWeek(dateStr))
}

/** Formats a YYYY-MM-DD date string for display, e.g. "Jan 5" or "Jan 5, 2026". */
export function formatDateLabel(
  dateStr: string,
  { year = false, long = false }: { year?: boolean; long?: boolean } = {},
): string {
  const [y, m, d] = dateStr.split("-").map(Number)
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString("en-US", {
    month: long ? "long" : "short",
    day: "numeric",
    ...(year ? { year: "numeric" as const } : {}),
    timeZone: "UTC",
  })
}

/** Today's date string in the browser's local timezone (client-only). */
export function localToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  return fromUtcMs(toUtcMs(value)) === value
}

/** Compact relative time ("just now", "5m ago", "3d ago") for feeds. */
export function timeAgo(from: Date, now: Date = new Date()): string {
  const s = Math.max(0, Math.floor((now.getTime() - from.getTime()) / 1000))
  if (s < 60) return "just now"
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  const w = Math.floor(d / 7)
  if (w < 5) return `${w}w ago`
  const mo = Math.floor(d / 30)
  if (mo < 12) return `${mo}mo ago`
  return `${Math.floor(d / 365)}y ago`
}
