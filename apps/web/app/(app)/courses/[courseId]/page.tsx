import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { CourseProgress } from "@/components/course-progress"
import { requireUserId } from "@/lib/auth"
import { getCourse } from "@/lib/courses"
import type { DashboardEnrollment } from "@/lib/dashboard"

export const metadata: Metadata = { title: "Course" }

function label(item: DashboardEnrollment, currentId: string | null) {
  if (item.status === "archived") return "Archived"
  if (item.id === currentId) return "You are here"
  return item.completedCount >= item.videoCount ? "Done" : "Up next"
}

function href(item: DashboardEnrollment) {
  if (item.status === "archived") return "/archived"
  return item.continueVideoId
    ? `/playlists/${item.id}/watch/${item.continueVideoId}`
    : "/dashboard"
}

export default async function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const [userId, { courseId }] = await Promise.all([requireUserId(), params])
  const course = await getCourse(userId, courseId)
  if (!course) notFound()

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 truncate text-xl font-semibold">{course.title}</h1>
        <Button variant="outline" size="sm" render={<Link href={`/courses/${course.id}/edit`} />}>
          Edit
        </Button>
      </div>
      <CourseProgress percent={course.percent} />

      {course.items.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          This course has no playlists. Use Edit to add some.
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {course.items.map((item, i) => (
            <li key={item.id}>
              <Link
                href={href(item)}
                aria-current={item.id === course.currentId ? "step" : undefined}
                className={cn(
                  "border-border bg-card hover:bg-secondary flex items-center gap-3 rounded-xl border p-4 transition-colors",
                  item.id === course.currentId && "border-brand",
                )}
              >
                <span className="text-muted-foreground w-6 text-center font-mono text-sm">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.title}</span>
                  <span className="text-muted-foreground font-mono text-xs">
                    {Math.min(item.completedCount, item.videoCount)}/{item.videoCount} videos
                  </span>
                </span>
                <span className="text-muted-foreground shrink-0 text-xs">
                  {label(item, course.currentId)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
