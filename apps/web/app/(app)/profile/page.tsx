import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Pencil } from "lucide-react"

import { requireUserId } from "@/lib/auth"
import { getFullProfile } from "@/lib/profile"
import { ProfileView } from "@/components/profile-view"

export const metadata: Metadata = { title: "Profile" }

export default async function MyProfilePage() {
  const userId = await requireUserId()
  const profile = await getFullProfile(userId)
  if (!profile) redirect("/dashboard")

  const actions = (
    <Link
      href="/settings"
      className="text-primary inline-flex items-center gap-1 text-sm hover:underline"
    >
      <Pencil className="size-3.5" />
      Edit profile
    </Link>
  )

  return <ProfileView profile={profile} actions={actions} />
}
