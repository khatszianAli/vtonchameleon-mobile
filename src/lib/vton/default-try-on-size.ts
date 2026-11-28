import type { GarmentSize } from "@/lib/types/vton"

/** Fixed fit bucket sent to the try-on API while size selection is hidden in the UI. */
export const DEFAULT_TRY_ON_SIZE = "M" as const satisfies GarmentSize
