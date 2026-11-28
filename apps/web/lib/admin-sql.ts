import { sql } from "drizzle-orm"

/** Zero-filled day axis for the last 14 days, for `generate_series` joins in admin charts. */
export const LAST_14_DAYS = sql`generate_series(
  date_trunc('day', now()) - interval '13 days',
  date_trunc('day', now()),
  interval '1 day'
) as d(day)`
