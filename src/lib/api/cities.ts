import type { City } from "@/lib/types/city"
import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export async function fetchCities(): Promise<City[]> {
  const res = await fetch(`${getApiBase()}/api/cities`, {
    headers: apiHeaders(),
    cache: "no-store",
  })
  if (!res.ok) {
    await ensureOk(res)
  }
  const data: unknown = await res.json()
  if (!Array.isArray(data)) {
    throw new Error("Invalid cities response")
  }
  return data.filter(
    (row): row is City =>
      typeof row === "object" &&
      row !== null &&
      typeof (row as City).id === "number" &&
      typeof (row as City).name === "string" &&
      typeof (row as City).slug === "string",
  )
}
