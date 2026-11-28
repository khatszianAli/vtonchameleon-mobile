import { router } from "expo-router"

import { productTryOnPath, productTryOnResultPath } from "@/lib/product-routes"

type Listener = () => void
const scrollListeners = new Set<Listener>()

/** Product screen registers a handler that scrolls to its try-on widget. */
export function onScrollToTryOnWidget(listener: Listener): () => void {
  scrollListeners.add(listener)
  return () => scrollListeners.delete(listener)
}

export function scrollToTryOnWidget(): void {
  scrollListeners.forEach((listener) => listener())
}

/** Open the product page at the try-on widget (result restored from `taskId` when given). */
export function openProductTryOn(productId: number, taskId?: string): void {
  router.push((taskId ? productTryOnResultPath(productId, taskId) : productTryOnPath(productId)) as never)
}
