
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { fetchCities } from "@/lib/api/cities"
import {
  persistCity,
  readPersistedCity,
} from "@/lib/city-storage"
import type { City, SelectedCity } from "@/lib/types/city"
import { localizeCities, localizeCity } from "@/lib/i18n/city-display"
import { t } from "@/lib/i18n/strings"

const CITY_RETRY_DELAYS_MS = [3_000, 8_000, 15_000, 30_000, 60_000]

interface CityContextValue {
  cities: City[]
  citiesLoading: boolean
  citiesError: string | null
  selectedCity: SelectedCity | null
  isHydrated: boolean
  promptOpen: boolean
  /** Bumps when city changes — catalog hooks should depend on this. */
  catalogRevision: number
  setCity: (city: SelectedCity) => void
  reloadCities: () => Promise<void>
}

const CityContext = createContext<CityContextValue | null>(null)

function resolveCityFromList(
  stored: SelectedCity | null,
  cities: City[],
): SelectedCity | null {
  if (!stored || cities.length === 0) return null
  const match = cities.find((c) => c.id === stored.id)
  if (match) return match
  return cities.find((c) => c.slug === stored.slug) ?? null
}

export function CityProvider({ children }: { children: ReactNode }) {
  const [cities, setCities] = useState<City[]>([])
  const [citiesLoading, setCitiesLoading] = useState(true)
  const [citiesError, setCitiesError] = useState<string | null>(null)
  const [selectedCity, setSelectedCity] = useState<SelectedCity | null>(null)
  const [isHydrated, setIsHydrated] = useState(false)
  const [promptOpen, setPromptOpen] = useState(false)
  const [catalogRevision, setCatalogRevision] = useState(0)

  const loadingRef = useRef(false)

  /** Returns null when the request failed (keeps the last good list on screen). */
  const loadCities = useCallback(async (): Promise<City[] | null> => {
    if (loadingRef.current) return null
    loadingRef.current = true
    setCitiesLoading(true)
    try {
      const list = localizeCities(await fetchCities())
      setCities(list)
      setCitiesError(null)
      return list
    } catch {
      setCitiesError(t.citiesLoadFailed)
      return null
    } finally {
      loadingRef.current = false
      setCitiesLoading(false)
    }
  }, [])

  const applyCityList = useCallback((list: City[]) => {
    const stored = readPersistedCity()
    const resolved = resolveCityFromList(stored, list)
    if (resolved) {
      const localized = localizeCity(resolved)
      setSelectedCity(localized)
      persistCity(localized)
      setPromptOpen(false)
    } else {
      setSelectedCity(null)
      setPromptOpen(list.length > 0)
    }
  }, [])

  const reloadCities = useCallback(async (): Promise<void> => {
    const list = await loadCities()
    if (list && !readPersistedCity()) applyCityList(list)
  }, [applyCityList, loadCities])

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    // The API sleeps when idle and can take a minute to wake up, so a failed first load
    // is retried in the background instead of leaving the city list empty until restart.
    const attempt = async (retry: number) => {
      const list = await loadCities()
      if (cancelled) return
      if (list) {
        applyCityList(list)
      } else {
        const stored = readPersistedCity()
        if (stored) setSelectedCity(localizeCity(stored))
        if (retry < CITY_RETRY_DELAYS_MS.length) {
          timer = setTimeout(() => void attempt(retry + 1), CITY_RETRY_DELAYS_MS[retry])
        }
      }
      setIsHydrated(true)
    }

    void attempt(0)
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [applyCityList, loadCities])

  const setCity = useCallback((city: SelectedCity) => {
    persistCity(city)
    setSelectedCity(city)
    setPromptOpen(false)
    setCatalogRevision((n) => n + 1)
  }, [])

  const value = useMemo(
    () => ({
      cities,
      citiesLoading,
      citiesError,
      selectedCity,
      isHydrated,
      promptOpen,
      catalogRevision,
      setCity,
      reloadCities,
    }),
    [
      cities,
      citiesLoading,
      citiesError,
      selectedCity,
      isHydrated,
      promptOpen,
      catalogRevision,
      setCity,
      reloadCities,
    ],
  )

  return <CityContext.Provider value={value}>{children}</CityContext.Provider>
}

export function useCity(): CityContextValue {
  const ctx = useContext(CityContext)
  if (!ctx) {
    throw new Error("useCity must be used within CityProvider")
  }
  return ctx
}
