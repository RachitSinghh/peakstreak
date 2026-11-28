import type { Metadata } from "next"

import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

import { DailyBarChart, Stat } from "@/components/admin/stat"
import { getEmailHealth } from "@/lib/admin-email"

export const metadata: Metadata = { title: "Email · Admin", robots: { index: false } }
export const dynamic = "force-dynamic"

export default async function AdminEmailPage() {
  const e = await getEmailHealth()

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Email</h1>
        <p className="text-muted-foreground text-sm">
          Reminder + completion email health. Open rate comes from provider open webhooks.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Stat label="Total sent" value={String(e.totalSent)} />
        <Stat label="Open rate" value={`${e.openRate}%`} />
        <Stat label="Reminder opt-outs" value={String(e.optOut)} />
      </div>

      {e.byType.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sent by type</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {e.byType.map((t) => (
              <div key={t.type} className="flex justify-between">
                <span className="text-muted-foreground">{t.type}</span>
                <span className="tabular-nums">{t.n}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sent, last 14 days</CardTitle>
        </CardHeader>
        <CardContent>
          <DailyBarChart data={e.daily} />
        </CardContent>
      </Card>
    </div>
  )
}
