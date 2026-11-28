import type { CompletedTryOnResult } from "@/lib/types/vton"

export type CompletedResultsByProductId = Record<number, CompletedTryOnResult>

export function setCompletedResult(
  results: CompletedResultsByProductId,
  result: CompletedTryOnResult,
): CompletedResultsByProductId {
  return { ...results, [result.productId]: result }
}

export function clearCompletedResult(
  results: CompletedResultsByProductId,
  productId: number,
): CompletedResultsByProductId {
  const next = { ...results }
  delete next[productId]
  return next
}
