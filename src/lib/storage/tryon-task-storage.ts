import type { GarmentCategory, GarmentSize } from "@/lib/types/vton"

/** Website keeps these in sessionStorage; the app keeps them for the current app session. */
export const TRY_ON_TASK_TTL_MS = 60 * 60 * 1000

export interface StoredTryOnTask {
  taskId: string
  productId: number
  size: GarmentSize
  category: GarmentCategory
  colorName?: string | null
  createdAt: number
  completedAt?: number
}

let tasks: Record<string, StoredTryOnTask> = {}

function prune(now = Date.now()) {
  tasks = Object.fromEntries(Object.entries(tasks).filter(([, task]) => now - task.createdAt <= TRY_ON_TASK_TTL_MS))
}

export function saveTryOnTask(task: StoredTryOnTask): void {
  prune(task.createdAt)
  tasks[String(task.productId)] = task
}

export function loadTryOnTask(productId: number): StoredTryOnTask | null {
  prune()
  return tasks[String(productId)] ?? null
}

export function clearTryOnTask(productId: number): void {
  delete tasks[String(productId)]
}

export function clearAllTryOnTasks(): void {
  tasks = {}
}
