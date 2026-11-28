import { Redirect } from "expo-router"

import { useAuth } from "@/context/auth-provider"

/** Public /wishlist → /profile/wishlist (or login). */
export default function WishlistRedirect() {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return null
  return <Redirect href={isAuthenticated ? "/profile/wishlist" : "/login?next=/profile/wishlist"} />
}
