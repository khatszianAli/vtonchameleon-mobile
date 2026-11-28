import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export interface TagRecord {
  id: number
  name: string
  slug: string
}

export async function fetchTags(): Promise<TagRecord[]> {
  const res = await fetch(`${getApiBase()}/api/tags`, { headers: apiHeaders() })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function createTag(name: string): Promise<TagRecord> {
  const res = await fetch(`${getApiBase()}/api/tags`, {
    method: "POST",
    headers: { ...apiHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ name: name.trim() }),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}
