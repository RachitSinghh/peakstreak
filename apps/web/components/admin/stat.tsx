import { Card, CardContent } from "@workspace/ui/components/card"

export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-muted-foreground text-sm">{label}</p>
      </CardContent>
    </Card>
  )
}

/** Zero-filled day-bucket bar chart, e.g. "signups/sends over the last 14 days". */
export function DailyBarChart({
  data,
  emptyLabel = "No data yet.",
}: {
  data: { day: string; n: number }[]
  emptyLabel?: string
}) {
  if (data.length === 0) return <p className="text-muted-foreground text-sm">{emptyLabel}</p>
  const peak = Math.max(1, ...data.map((d) => d.n))
  return (
    <div className="flex items-end gap-1.5" style={{ height: 96 }}>
      {data.map((d) => (
        <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-muted-foreground text-[10px]">{d.n || ""}</span>
          <div
            className="bg-primary/70 w-full rounded-sm"
            style={{ height: `${(d.n / peak) * 72}px`, minHeight: d.n ? 3 : 0 }}
            title={`${d.day}: ${d.n}`}
          />
          <span className="text-muted-foreground text-[10px]">{d.day.slice(5)}</span>
        </div>
      ))}
    </div>
  )
}
