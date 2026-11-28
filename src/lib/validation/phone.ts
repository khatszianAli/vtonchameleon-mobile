/** Matches backend `users._PHONE_RE`. */
const PHONE_RE = /^\+?[\d\s\-()]{7,32}$/

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return true
  return PHONE_RE.test(trimmed)
}
