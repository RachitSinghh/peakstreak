import { and, asc, desc, eq, inArray } from "drizzle-orm"
import { z } from "zod"

import { getDashboard, type DashboardEnrollment } from "@/lib/dashboard"
import { db, schema } from "@/lib/db"
import { nextUnwatchedVideo } from "@/lib/progress"

export const courseInput = z.object({
  title: z.string().trim().min(1).max(120),
  enrollmentIds: z.array(z.string().uuid()).min(1).max(50),
})

type ProgressItem = Pick<DashboardEnrollment, "id" | "status" | "videoCount" | "completedCount">

export function summarizeCourse(items: ProgressItem[]) {
  const videoCount = items.reduce((sum, i) => sum + i.videoCount, 0)
  const completedCount = items.reduce(
    (sum, i) => sum + Math.min(i.completedCount, i.videoCount),
    0,
  )
  const current = items.find((i) => i.status !== "archived" && i.completedCount < i.videoCount)
  return {
    videoCount,
    completedCount,
    percent: videoCount === 0 ? 0 : Math.floor((completedCount / videoCount) * 100),
    currentId: current?.id ?? null,
  }
}

export type CourseDetail = {
  id: string
  title: string
  items: DashboardEnrollment[]
} & ReturnType<typeof summarizeCourse>

const isUuid = (value: string) => z.string().uuid().safeParse(value).success

const ownedCourse = (userId: string, courseId: string) =>
  and(eq(schema.courses.id, courseId), eq(schema.courses.userId, userId))

async function ownsEnrollments(userId: string, ids: string[]) {
  const owned = await db
    .select({ id: schema.userPlaylists.id })
    .from(schema.userPlaylists)
    .where(and(eq(schema.userPlaylists.userId, userId), inArray(schema.userPlaylists.id, ids)))
  return owned.length === ids.length
}

export async function saveCourse(
  userId: string,
  input: z.input<typeof courseInput>,
  courseId?: string,
): Promise<string | null> {
  const parsed = courseInput.safeParse(input)
  if (!parsed.success || (courseId !== undefined && !isUuid(courseId))) return null
  const { title } = parsed.data
  const enrollmentIds = [...new Set(parsed.data.enrollmentIds)]
  if (!(await ownsEnrollments(userId, enrollmentIds))) return null

  return db.transaction(async (tx) => {
    const [course] = courseId
      ? await tx
          .update(schema.courses)
          .set({ title, updatedAt: new Date() })
          .where(ownedCourse(userId, courseId))
          .returning({ id: schema.courses.id })
      : await tx
          .insert(schema.courses)
          .values({ userId, title })
          .returning({ id: schema.courses.id })
    if (!course) return null

    await tx.delete(schema.coursePlaylists).where(eq(schema.coursePlaylists.courseId, course.id))
    await tx.insert(schema.coursePlaylists).values(
      enrollmentIds.map((userPlaylistId, position) => ({
        courseId: course.id,
        userPlaylistId,
        position,
      })),
    )
    return course.id
  })
}

export async function deleteCourse(userId: string, courseId: string): Promise<boolean> {
  if (!isUuid(courseId)) return false
  const deleted = await db
    .delete(schema.courses)
    .where(ownedCourse(userId, courseId))
    .returning({ id: schema.courses.id })
  return deleted.length > 0
}

async function getLibrary(userId: string) {
  const { active, completed, archived } = await getDashboard(userId)
  return new Map([...active, ...completed, ...archived].map((e) => [e.id, e]))
}

async function toDetail(
  course: { id: string; title: string },
  library: Map<string, DashboardEnrollment>,
): Promise<CourseDetail> {
  const rows = await db
    .select({ userPlaylistId: schema.coursePlaylists.userPlaylistId })
    .from(schema.coursePlaylists)
    .where(eq(schema.coursePlaylists.courseId, course.id))
    .orderBy(asc(schema.coursePlaylists.position))
  const items = rows.flatMap((row) => library.get(row.userPlaylistId) ?? [])
  return { id: course.id, title: course.title, items, ...summarizeCourse(items) }
}

export async function getCourse(userId: string, courseId: string): Promise<CourseDetail | null> {
  if (!isUuid(courseId)) return null
  const course = await db.query.courses.findFirst({ where: ownedCourse(userId, courseId) })
  if (!course) return null
  const detail = await toDetail(course, await getLibrary(userId))
  return { ...detail, items: await withCurrentVideo(detail) }
}

async function withCurrentVideo({ items, currentId }: CourseDetail) {
  return Promise.all(
    items.map(async (item) => {
      if (item.id !== currentId || item.continueVideoId) return item
      const next = await nextUnwatchedVideo(item.id)
      return { ...item, continueVideoId: next?.videoId ?? null }
    }),
  )
}

export async function listCourses(userId: string): Promise<CourseDetail[]> {
  const courses = await db.query.courses.findMany({
    where: eq(schema.courses.userId, userId),
    orderBy: desc(schema.courses.createdAt),
  })
  if (courses.length === 0) return []
  const library = await getLibrary(userId)
  return Promise.all(courses.map((course) => toDetail(course, library)))
}
