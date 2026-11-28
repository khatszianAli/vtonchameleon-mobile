export type ProductCurrency = "KGS" | "USD" | "RUB" | "EUR"

export const DEFAULT_CURRENCY: ProductCurrency = "KGS"

export const CURRENCY_OPTIONS: {
  value: ProductCurrency
  label: string
}[] = [
  { value: "KGS", label: "KGS (som)" },
  { value: "USD", label: "USD ($)" },
  { value: "RUB", label: "RUB (₽)" },
  { value: "EUR", label: "EUR (€)" },
]

const SYMBOLS: Record<ProductCurrency, string> = {
  KGS: "сом",
  USD: "$",
  RUB: "₽",
  EUR: "€",
}

export function normalizeCurrency(code: string | undefined | null): ProductCurrency {
  const upper = (code ?? DEFAULT_CURRENCY).toUpperCase()
  if (upper === "USD" || upper === "RUB" || upper === "EUR" || upper === "KGS") {
    return upper
  }
  return DEFAULT_CURRENCY
}

/** Formats a numeric price with currency for storefront display. */
export function formatProductPrice(
  amount: number,
  currency: string | undefined | null,
): string {
  const code = normalizeCurrency(currency)
  const value = Number.isFinite(amount) ? amount : 0
  const formatted = value.toLocaleString("ru-RU", {
    minimumFractionDigits: code === "KGS" ? 0 : 2,
    maximumFractionDigits: code === "KGS" ? 0 : 2,
  })

  if (code === "KGS") {
    return `${formatted} ${SYMBOLS.KGS}`
  }
  if (code === "USD") {
    return `${SYMBOLS.USD}${formatted}`
  }
  if (code === "RUB") {
    return `${formatted} ${SYMBOLS.RUB}`
  }
  return `${formatted} ${SYMBOLS.EUR}`
}
