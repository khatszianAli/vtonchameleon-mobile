export interface TryOnUsageValues {
  tryon_allocated: number
  tryon_used: number
  tryon_remaining: number
}

export type TryOnUsageLevel = "normal" | "low" | "exhausted"

export function getTryOnUsageLevel(usage: TryOnUsageValues): TryOnUsageLevel {
  if (usage.tryon_remaining <= 0) return "exhausted"
  if (
    usage.tryon_allocated > 0 &&
    usage.tryon_remaining / usage.tryon_allocated <= 0.2
  ) {
    return "low"
  }
  return "normal"
}
