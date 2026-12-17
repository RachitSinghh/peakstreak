import { beforeEach, describe, expect, it } from "vitest"

import { db, resetDb, schema, seedEnrollment, seedUser } from "./helpers"

import { deleteCourse, getCourse, listCourses, saveCourse, summarizeCourse } from "@/lib/courses"

describe("summarizeCourse", () => {
  it("summarizes progress and picks the first unfinished playlist", () => {
    expect(
      summarizeCourse([
        { id: "a", status: "completed", videoCount: 2, completedCount: 2 },
        { id: "b", status: "archived", videoCount: 2, completedCount: 0 },
        { id: "c", status: "active", videoCount: 4, completedCount: 1 },
      ]),
    ).toEqual({ videoCount: 8, completedCount: 3, percent: 37, currentId: "c" })
  })
  it("treats a completed playlist with new videos as current", () => {
    expect(
      summarizeCourse([{ id: "a", status: "completed", videoCount: 3, completedCount: 2 }]).currentId,
    ).toBe("a")
  })
  it("never goes past 100 percent and handles an empty course", () => {
    expect(
      summarizeCourse([{ id: "a", status: "active", videoCount: 1, completedCount: 5 }]).percent,
    ).toBe(100)
    expect(summarizeCourse([])).toEqual({
      videoCount: 0,
      completedCount: 0,
      percent: 0,
      currentId: null,
    })
  })
})

async function seedLibrary() {
  const user = await seedUser()
  const seeded = []
  for (let i = 0; i < 3; i++) seeded.push(await seedEnrollment({ userId: user.id, videoCount: 2 }))
  const [a, b, c] = seeded.map((s) => s.enrollment.id) as [string, string, string]
  return { user, a, b, c, firstVideoId: seeded[0]!.videos[0]!.id }
}

describe("courses", () => {
  beforeEach(resetDb)

  it("keeps the chosen order and drops duplicates", async () => {
    const { user, a, b, c } = await seedLibrary()
    const id = await saveCourse(user.id, { title: "Quant", enrollmentIds: [c, a, c, b] })
    expect((await getCourse(user.id, id!))!.items.map((i) => i.id)).toEqual([c, a, b])
  })

  it("reorders and deletes without touching progress", async () => {
    const { user, a, b, c, firstVideoId } = await seedLibrary()
    await db
      .insert(schema.videoProgress)
      .values({ userPlaylistId: a, videoId: firstVideoId, isCompleted: true })
    const id = (await saveCourse(user.id, { title: "Quant", enrollmentIds: [a, b, c] }))!

    await saveCourse(user.id, { title: "Quant v2", enrollmentIds: [c, b, a] }, id)
    const reordered = (await getCourse(user.id, id))!
    expect(reordered.title).toBe("Quant v2")
    expect(reordered.items.map((i) => i.id)).toEqual([c, b, a])
    expect(reordered.completedCount).toBe(1)

    expect(await deleteCourse(user.id, id)).toBe(true)
    expect(await getCourse(user.id, id)).toBeNull()
    expect(await db.query.videoProgress.findMany()).toHaveLength(1)
    expect(await db.query.userPlaylists.findMany()).toHaveLength(3)
  })

  it("hides a course from other users", async () => {
    const { user, a } = await seedLibrary()
    const other = await seedUser()
    const theirs = await seedEnrollment({ userId: other.id, videoCount: 1 })
    const id = (await saveCourse(user.id, { title: "Mine", enrollmentIds: [a] }))!
    const takeover = { title: "Stolen", enrollmentIds: [theirs.enrollment.id] }

    expect(await getCourse(other.id, id)).toBeNull()
    expect(await saveCourse(other.id, takeover, id)).toBeNull()
    expect(await deleteCourse(other.id, id)).toBe(false)
    expect((await getCourse(user.id, id))!.title).toBe("Mine")
  })

  it("rejects another user's playlist and a blank title", async () => {
    const { user, a } = await seedLibrary()
    const other = await seedUser()
    expect(await saveCourse(other.id, { title: "X", enrollmentIds: [a] })).toBeNull()
    expect(await saveCourse(user.id, { title: "  ", enrollmentIds: [a] })).toBeNull()
    expect(await listCourses(user.id)).toEqual([])
    expect(await listCourses(other.id)).toEqual([])
  })

  it("returns null for a malformed id", async () => {
    const { user } = await seedLibrary()
    expect(await getCourse(user.id, "not-a-uuid")).toBeNull()
    expect(await deleteCourse(user.id, "not-a-uuid")).toBe(false)
  })

  it("survives its playlists being removed from the library", async () => {
    const { user, a, b } = await seedLibrary()
    const id = (await saveCourse(user.id, { title: "Quant", enrollmentIds: [a, b] }))!
    await db.delete(schema.userPlaylists)
    const course = (await getCourse(user.id, id))!
    expect(course.items).toEqual([])
    expect(course.percent).toBe(0)
    expect(course.currentId).toBeNull()
  })

  it("links the current playlist to its unwatched video after it was completed", async () => {
    const { user, a, firstVideoId } = await seedLibrary()
    await db.update(schema.userPlaylists).set({ status: "completed" })
    const id = (await saveCourse(user.id, { title: "Quant", enrollmentIds: [a] }))!
    const item = (await getCourse(user.id, id))!.items[0]!
    expect(item.continueVideoId).toBe(firstVideoId)
  })
})
