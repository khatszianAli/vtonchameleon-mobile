import { router, usePathname } from "expo-router"
import { useEffect } from "react"

import { useAuth } from "@/context/auth-provider"

/** Redirect guests to /login?next=<current path> (site pages do this with router.replace). */
export function useRequireAuth(nextPath?: string) {
  const { isAuthenticated, isLoading, user } = useAuth()
  const pathname = usePathname()
  useEffect(() => {
    if (isLoading || isAuthenticated) return
    router.replace({ pathname: "/login", params: { next: nextPath ?? pathname } })
  }, [isAuthenticated, isLoading, nextPath, pathname])
  return { ready: !isLoading && isAuthenticated, user }
}
