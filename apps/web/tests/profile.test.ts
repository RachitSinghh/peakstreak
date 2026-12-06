import { beforeEach, describe, expect, it } from "vitest"

import { resetDb, seedUser } from "./helpers"

import { getFullProfile } from "@/lib/profile"

describe("profile", () => {
  beforeEach(resetDb)

  it("returns identity and stats for an existing user, null for unknown", async () => {
    const owner = await seedUser({ username: "owner", name: "Ada Lovelace" })
    const full = await getFullProfile(owner.id)
    expect(full?.username).toBe("owner")
    expect(full?.displayName).toBe("Ada")
    expect(full).toHaveProperty("currentStreak")
    expect(await getFullProfile("00000000-0000-0000-0000-000000000000")).toBeNull()
  })
})
