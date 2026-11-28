import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { FollowList } from "@/components/follow-list"
import { currentUserId } from "@/lib/auth"
import { canViewProfile, getFollowList } from "@/lib/follows"
import { getProfileIdentity } from "@/lib/profile"

const KIND = {
  followers: {
    title: "Followers",
    label: (name: string) => `Followers of ${name}`,
    emptyLabel: "No followers yet.",
  },
  following: {
    title: "Following",
    label: (name: string) => `${name} follows`,
    emptyLabel: "Not following anyone yet.",
  },
} as const

type Params = Promise<{ username: string; kind: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { kind } = await params
  const meta = KIND[kind as keyof typeof KIND]
  return { title: meta?.title ?? "Not found", robots: { index: false, follow: false } }
}

export default async function FollowListPage({ params }: { params: Params }) {
  const { username, kind } = await params
  const meta = KIND[kind as keyof typeof KIND]
  if (!meta) notFound()

  const identity = await getProfileIdentity(username)
  const viewerId = await currentUserId()
  const canView = identity && viewerId ? await canViewProfile(viewerId, identity.userId) : false

  if (!identity || !canView) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="mb-2 text-xl font-semibold">Not available</h1>
        <Link href="/" className="text-primary text-sm underline underline-offset-4">
          Go to PeakStreak
        </Link>
      </div>
    )
  }

  const entries = await getFollowList(identity.userId, kind as "followers" | "following")
  return (
    <FollowList
      ownerUsername={identity.username ?? identity.userId}
      title={meta.label(identity.displayName)}
      emptyLabel={meta.emptyLabel}
      entries={entries}
    />
  )
}
