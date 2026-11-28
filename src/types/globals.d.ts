/** Next.js fetch extension used by shared website API modules; ignored on native. */
interface RequestInit {
  next?: { revalidate?: number | false; tags?: string[] }
}
