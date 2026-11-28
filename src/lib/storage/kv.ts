/** Synchronous key/value storage (native: SQLite-backed kv-store). */
import Storage from "expo-sqlite/kv-store"

export const kv = {
  get(key: string): string | null {
    try {
      return Storage.getItemSync(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string): void {
    try {
      Storage.setItemSync(key, value)
    } catch {
      /* ignore */
    }
  },
  remove(key: string): void {
    try {
      Storage.removeItemSync(key)
    } catch {
      /* ignore */
    }
  },
}
