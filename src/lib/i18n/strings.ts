/** Dynamic UI copy — Russian or English based on locale. */

import { getUiLocale } from "@/lib/i18n/locale"
import { en } from "@/lib/i18n/locales/en"
import { ru, type Strings } from "@/lib/i18n/locales/ru"

function resolveStrings(): Strings {
  return (getUiLocale() === "en" ? en : ru) as Strings
}

export const t: Strings = new Proxy({} as Strings, {
  get(_target, prop: string | symbol) {
    const strings = resolveStrings()
    const value = strings[prop as keyof Strings]
    return typeof value === "function" ? value.bind(strings) : value
  },
})

export type { Strings }
