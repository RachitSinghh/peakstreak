import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CourseForm } from "@/components/course-form"
import { requireUserId } from "@/lib/auth"
import { getCourse } from "@/lib/courses"
import { getDashboard } from "@/lib/dashboard"

export const metadata: Metadata = { title: "Edit course" }

export default async function EditCoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const [userId, { courseId }] = await Promise.all([requireUserId(), params])
  const [course, { active, completed }] = await Promise.all([
    getCourse(userId, courseId),
    getDashboard(userId),
  ])
  if (!course) notFound()

  const archivedInCourse = course.items.filter((i) => i.status === "archived")
  const options = [...active, ...completed, ...archivedInCourse].map(({ id, title }) => ({
    id,
    title,
  }))

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-xl font-semibold">Edit course</h1>
      <CourseForm
        courseId={course.id}
        initial={{ title: course.title, enrollmentIds: course.items.map((i) => i.id) }}
        options={options}
      />
    </div>
  )
}
