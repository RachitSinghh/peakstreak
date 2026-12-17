"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

import { deleteCourseAction, saveCourseAction } from "@/app/(app)/courses/actions"

type Option = { id: string; title: string }

function moved(ids: string[], from: number, to: number) {
  const next = [...ids]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

export function CourseForm({
  options,
  initial,
  courseId,
}: {
  options: Option[]
  initial?: { title: string; enrollmentIds: string[] }
  courseId?: string
}) {
  const [title, setTitle] = useState(initial?.title ?? "")
  const [selected, setSelected] = useState(initial?.enrollmentIds ?? [])
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const titles = new Map(options.map((o) => [o.id, o.title]))
  const unselected = options.filter((o) => !selected.includes(o.id))
  const canSubmit = title.trim() !== "" && selected.length > 0 && !pending

  function submit() {
    setError(null)
    start(async () => {
      const result = await saveCourseAction({ title, enrollmentIds: selected }, courseId)
      if (result?.error) setError(result.error)
    })
  }

  function remove() {
    if (!courseId) return
    if (!window.confirm("Delete this course? Your playlists and progress stay.")) return
    start(() => deleteCourseAction(courseId))
  }

  const deleteButton = courseId && (
    <Button variant="destructive" onClick={remove} disabled={pending}>
      Delete course
    </Button>
  )

  if (options.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4">
        <Link href="/playlists/new" className="text-muted-foreground text-sm underline">
          Add a playlist first.
        </Link>
        {deleteButton}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="border-border bg-card flex flex-col gap-5 rounded-xl border p-5">
        <div>
          <Label htmlFor="course-title" className="mb-2 block">
            Course name
          </Label>
          <Input
            id="course-title"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Quant trading"
          />
        </div>

        {selected.length > 0 && (
          <ol className="flex flex-col gap-2" aria-label="Playlists in order">
            {selected.map((id, i) => (
              <li key={id} className="border-border flex items-center gap-2 rounded-md border p-2">
                <span className="text-muted-foreground w-6 text-center font-mono text-sm">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{titles.get(id)}</span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${titles.get(id)} up`}
                  disabled={i === 0}
                  onClick={() => setSelected(moved(selected, i, i - 1))}
                >
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${titles.get(id)} down`}
                  disabled={i === selected.length - 1}
                  onClick={() => setSelected(moved(selected, i, i + 1))}
                >
                  <ArrowDown />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${titles.get(id)}`}
                  onClick={() => setSelected(selected.filter((s) => s !== id))}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ol>
        )}

        {unselected.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium">Your playlists</p>
            <ul className="flex flex-col gap-2">
              {unselected.map((o) => (
                <li key={o.id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm">{o.title}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Add ${o.title}`}
                    onClick={() => setSelected([...selected, o.id])}
                  >
                    <Plus />
                    Add
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center justify-between gap-3">
        <Button size="lg" onClick={submit} disabled={!canSubmit}>
          {courseId ? "Save course" : "Create course"}
        </Button>
        {deleteButton}
      </div>
    </div>
  )
}
