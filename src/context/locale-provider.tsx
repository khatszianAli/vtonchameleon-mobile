import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

import { getUiLocale, setUiLocale, subscribeUiLocale, type UiLocale } from "@/lib/i18n/locale"

const LocaleContext = createContext<{ locale: UiLocale; setLocale: (l: UiLocale) => void }>({
  locale: "ru",
  setLocale: setUiLocale,
})

/**
 * `t` (lib/i18n/strings) reads the current locale lazily; re-keying the tree on
 * change re-renders every screen with the new language (the site reloads the page).
 */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<UiLocale>(getUiLocale())
  useEffect(() => subscribeUiLocale(setLocale), [])
  return (
    <LocaleContext.Provider value={{ locale, setLocale: setUiLocale }}>
      <LocaleKeyed key={locale}>{children}</LocaleKeyed>
    </LocaleContext.Provider>
  )
}

function LocaleKeyed({ children }: { children: ReactNode }) {
  return <>{children}</>
}

export function useLocale() {
  return useContext(LocaleContext)
}
