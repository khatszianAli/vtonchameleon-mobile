/** Parsed search bar input — supports `#tag` shorthand. */
export type ParsedSearchQuery = {
  /** Plain text query for name/SKU/tag full-text search */
  q: string
  /** When user typed `#sale`, navigate with tag filter instead */
  tag?: string
}

export function parseSearchQuery(raw: string): ParsedSearchQuery {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { q: "" }
  }
  if (trimmed.startsWith("#")) {
    const tagValue = trimmed.slice(1).trim()
    if (tagValue) {
      return { q: "", tag: tagValue }
    }
    return { q: "" }
  }
  return { q: trimmed }
}

/** Strip leading `#` for API `q` params (backend also handles this). */
export function normalizeSearchQueryText(raw: string): string {
  return raw.trim().replace(/^#+/, "").trim()
}

export function buildSearchResultsHref(parsed: ParsedSearchQuery): string {
  const params = new URLSearchParams()
  if (parsed.tag) {
    params.set("tag", parsed.tag)
  } else if (parsed.q) {
    params.set("q", parsed.q)
  }
  const qs = params.toString()
  return qs ? `/search?${qs}` : "/search"
}
