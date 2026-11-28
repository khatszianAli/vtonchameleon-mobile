import { Redirect } from "expo-router"

/** Legacy cart route — checkout removed on the site too. */
export default function CartRedirect() {
  return <Redirect href="/" />
}
