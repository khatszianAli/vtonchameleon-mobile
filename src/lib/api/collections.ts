import type {
  StorefrontCollection,
  StorefrontCollectionListResponse,
} from "@/lib/api/collections-types"
import { getApiBase, ensureOk } from "@/lib/api/http"

function getServerApiBase(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://127.0.0.1:8000"
  )
}

/** Server-side fetch for homepage collections (ISR-friendly). */
export async function fetchHomeCollectionsServer(): Promise<StorefrontCollectionListResponse> {
  const res = await fetch(`${getServerApiBase()}/api/collections`, {
    next: { revalidate: 60 },
  })
  if (!res.ok) {
    return { collections: [], hero: null }
  }
  return res.json()
}

/** Server-side fetch for a collection landing page. */
export async function fetchCollectionBySlugServer(
  slug: string,
): Promise<StorefrontCollection | null> {
  const res = await fetch(`${getServerApiBase()}/api/collections/${encodeURIComponent(slug)}`, {
    next: { revalidate: 60 },
  })
  if (!res.ok) {
    return null
  }
  return res.json()
}

/** Client-side fetch for homepage collections. */
export async function fetchHomeCollections(): Promise<StorefrontCollectionListResponse> {
  const res = await fetch(`${getApiBase()}/api/collections`, { cache: "no-store" })
  if (!res.ok) {
    await ensureOk(res)
  }
  return res.json()
}

export async function fetchCollectionBySlug(slug: string): Promise<StorefrontCollection> {
  const res = await fetch(`${getApiBase()}/api/collections/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  })
  if (!res.ok) {
    await ensureOk(res)
  }
  return res.json()
}
