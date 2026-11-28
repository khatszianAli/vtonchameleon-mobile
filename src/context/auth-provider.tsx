import { router } from "expo-router"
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

import {
  isLoginPending2fa,
  isRegisterPending,
  login as apiLogin,
  logoutSession,
  register as apiRegister,
  type AuthUser,
} from "@/lib/api/auth"
import { installCredentialedApiFetch } from "@/lib/api/http"
import { fetchCurrentUser } from "@/lib/api/users"
import { resolvePostAuthRedirect } from "@/lib/auth/post-login-redirect"
import {
  clearRememberSession,
  storeRememberSession,
  storeTwoFactorChallengeToken,
} from "@/lib/auth/session-memory"
import { invalidateCatalogCache } from "@/lib/catalog-cache"

installCredentialedApiFetch()

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string, rememberSession?: boolean, redirectTo?: string) => Promise<void>
  register: (
    email: string,
    password: string,
    passwordConfirm: string,
    name?: string,
    redirectTo?: string,
    accountType?: "buyer" | "seller",
    rememberSession?: boolean,
  ) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
  establishSession: (user?: AuthUser) => Promise<AuthUser>
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Same flow as the website AuthProvider. The session lives in the backend's
 * HttpOnly cookie, which the native HTTP stack persists on its own.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const sessionEpoch = useRef(0)

  const hydrate = useCallback(async () => {
    const epoch = sessionEpoch.current
    try {
      const me = await fetchCurrentUser()
      if (epoch === sessionEpoch.current) setUser(me)
    } catch {
      if (epoch === sessionEpoch.current) setUser(null)
    } finally {
      if (epoch === sessionEpoch.current) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  const login = useCallback(
    async (email: string, password: string, rememberSession = true, redirectTo?: string) => {
      const data = await apiLogin(email, password, rememberSession)
      if (isLoginPending2fa(data)) {
        storeTwoFactorChallengeToken(data.challenge_token)
        storeRememberSession(rememberSession)
        router.push({ pathname: "/login/verify-2fa", params: { email: data.email, next: redirectTo ?? "" } })
        return
      }
      clearRememberSession()
      setUser(data.user)
      invalidateCatalogCache()
      router.replace(resolvePostAuthRedirect(redirectTo, data.user.role) as never)
    },
    [],
  )

  const register = useCallback(
    async (
      email: string,
      password: string,
      passwordConfirm: string,
      name?: string,
      redirectTo?: string,
      accountType: "buyer" | "seller" = "buyer",
      rememberSession = true,
    ) => {
      const data = await apiRegister({
        email,
        password,
        password_confirm: passwordConfirm,
        name,
        account_type: accountType,
      })
      if (isRegisterPending(data)) {
        storeRememberSession(rememberSession)
        router.push({ pathname: "/verify-email", params: { email: data.email, next: redirectTo ?? "" } })
        return
      }
      clearRememberSession()
      setUser(data.user)
      invalidateCatalogCache()
      router.replace(resolvePostAuthRedirect(redirectTo, data.user.role) as never)
    },
    [],
  )

  const logout = useCallback(() => {
    void (async () => {
      try {
        await logoutSession()
      } catch {
        // Local cleanup still happens if the request fails.
      } finally {
        setUser(null)
        invalidateCatalogCache()
        router.replace("/login")
      }
    })()
  }, [])

  const refreshUser = useCallback(async () => {
    setUser(await fetchCurrentUser())
  }, [])

  const establishSession = useCallback(async (sessionUser?: AuthUser) => {
    sessionEpoch.current += 1
    if (sessionUser) {
      setUser(sessionUser)
      setIsLoading(false)
      return sessionUser
    }
    const me = await fetchCurrentUser()
    setUser(me)
    setIsLoading(false)
    return me
  }, [])

  const value = useMemo(
    () => ({
      user,
      token: null,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshUser,
      establishSession,
    }),
    [user, isLoading, login, register, logout, refreshUser, establishSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
