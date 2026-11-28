import { t } from "@/lib/i18n/strings"

export type QualityBand = "high" | "medium" | "low"

export function qualityBand(score: number | null | undefined): QualityBand | null {
  if (score == null) return null
  if (score >= 75) return "high"
  if (score >= 50) return "medium"
  return "low"
}

export function qualityBandLabel(score: number | null | undefined): string {
  const band = qualityBand(score)
  if (band === "high") return t.qualityScoreHigh
  if (band === "medium") return t.qualityScoreMedium
  if (band === "low") return t.qualityScoreLow
  return "—"
}
