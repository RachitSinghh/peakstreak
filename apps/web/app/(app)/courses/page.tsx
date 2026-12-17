import type { Metadata } from "next"
import Link from "next/link"

import { Button } from "@workspace/ui/components/button"

import { CourseProgress } from "@/components/course-progress"
import { requireUserId } from "@/lib/auth"
import { listCourses } from "@/lib/courses"

export const metadata: Metadata = { title: "Courses" }

export default async function CoursesPage() {
  const userId = await requireUserId()
  const courses = await listCourses(userId)

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Courses</h1>
        <Button size="sm" render={<Link href="/courses/new" />}>
          New course
        </Button>
      </div>

      {courses.length === 0 ? (
        <p className="border-border bg-card text-muted-foreground rounded-xl border border-dashed px-6 py-16 text-center text-sm">
          Group playlists into one learning path.
        </p>
      ) : (
        courses.map((course) => (
          <Link
            key={course.id}
            href={`/courses/${course.id}`}
            className="border-border bg-card hover:bg-secondary flex flex-col gap-3 rounded-xl border p-5 transition-colors"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="min-w-0 truncate font-semibold">{course.title}</h2>
              <span className="text-muted-foreground shrink-0 text-xs">
                {course.items.length} {course.items.length === 1 ? "playlist" : "playlists"}
              </span>
            </div>
            <CourseProgress percent={course.percent} />
          </Link>
        ))
      )}
    </div>
  )
}
