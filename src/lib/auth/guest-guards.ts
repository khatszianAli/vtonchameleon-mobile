import { router } from "expo-router"

import { clearStoredToken } from "@/lib/auth/token"

let lastPath = "/"

/** Remember the current route so login can send the user back. */
export function setCurrentPathForAuth(path: string): void {
  lastPath = path
}

/** Send the user to login with a return path. */
export function redirectToLogin(nextPath?: string): void {
  const next = nextPath ?? lastPath
  router.push({ pathname: "/login", params: { next } })
}

/** Handle 401 from protected APIs — prompt re-login. */
export function handleApiUnauthorized(message?: string): void {
  clearStoredToken()
  redirectToLogin()
  void message
}
