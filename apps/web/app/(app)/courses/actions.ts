"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { requireUserId } from "@/lib/auth"
import { deleteCourse, saveCourse } from "@/lib/courses"

export async function saveCourseAction(
  input: { title: string; enrollmentIds: string[] },
  courseId?: string,
): Promise<{ error: string }> {
  const userId = await requireUserId()
  const id = await saveCourse(userId, input, courseId)
  if (!id) return { error: "Give the course a name and pick at least one playlist." }
  revalidatePath("/courses")
  redirect(`/courses/${id}`)
}

export async function deleteCourseAction(courseId: string): Promise<void> {
  const userId = await requireUserId()
  await deleteCourse(userId, courseId)
  revalidatePath("/courses")
  redirect("/courses")
}
