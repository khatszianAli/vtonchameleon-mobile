/** Product city scope for vendor FormData payloads. */

export function resolveProductCityIdsFromRecord(
  cityIds: number[] | undefined,
  legacyCityId?: number | null,
): number[] {
  if (cityIds?.length) {
    return [...cityIds].sort((a, b) => a - b)
  }
  if (legacyCityId != null && legacyCityId > 0) {
    return [legacyCityId]
  }
  return []
}

/** Append multi-city scope; empty array = visible in all seller operating cities. */
export function appendProductCityIdsToFormData(
  form: FormData,
  cityIds: number[],
): void {
  form.append("city_ids", JSON.stringify(cityIds))
}
