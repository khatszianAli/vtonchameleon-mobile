import type { Category } from "@/lib/types/category"
import { getApiBase, ensureOk } from "@/lib/api/http"

export async function fetchCategories(): Promise<Category[]> {
  const res = await fetch(`${getApiBase()}/api/categories`)
  if (!res.ok) await ensureOk(res)
  return res.json()
}
