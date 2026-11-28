import { Redirect } from "expo-router"

/** Legacy route — renamed to the users moderation hub (same as the website). */
export default function AdminCustomersRedirect() {
  return <Redirect href="/admin/users" />
}
