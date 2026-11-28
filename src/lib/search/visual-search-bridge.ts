type VisualSearchOpener = () => void

let opener: VisualSearchOpener | null = null

export function registerVisualSearchOpener(fn: VisualSearchOpener | null): void {
  opener = fn
}

export function requestVisualSearchPicker(): void {
  opener?.()
}
