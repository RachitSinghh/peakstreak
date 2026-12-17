import type { Metadata } from "next"

import { CourseForm } from "@/components/course-form"
import { requireUserId } from "@/lib/auth"
import { getDashboard } from "@/lib/dashboard"

export const metadata: Metadata = { title: "New course" }

export default async function NewCoursePage() {
  const userId = await requireUserId()
  const { active, completed } = await getDashboard(userId)

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-xl font-semibold">New course</h1>
      <CourseForm options={[...active, ...completed].map(({ id, title }) => ({ id, title }))} />
    </div>
  )
}
