
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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

  const loadCities = useCallback(async (): Promise<City[]> => {
    setCitiesLoading(true)
    try {
      const list = localizeCities(await fetchCities())
      setCities(list)
      setCitiesError(null)
      return list
    } catch {
      setCities([])
      setCitiesError("Не удалось загрузить города")
      return []
    } finally {
      setCitiesLoading(false)
    }
  }, [])

  const reloadCities = useCallback(async (): Promise<void> => {
    await loadCities()
  }, [loadCities])

  useEffect(() => {
    let cancelled = false

    const bootstrap = async () => {
      const list = await loadCities()
      if (cancelled) return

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

      setIsHydrated(true)
    }

    void bootstrap()
    return () => {
      cancelled = true
    }
  }, [loadCities])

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
