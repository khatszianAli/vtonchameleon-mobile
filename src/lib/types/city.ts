/** Marketplace city — matches GET /api/cities and product geo fields. */
export interface City {
  id: number
  name: string
  slug: string
}

/** Persisted shopper selection (cookie + localStorage). */
export type SelectedCity = City
