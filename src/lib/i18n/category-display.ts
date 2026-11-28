import { t, type Strings } from "@/lib/i18n/strings"

type CategoryStrings = Pick<
  Strings,
  | "productCatalog"
  | "shopCategoryWomen"
  | "shopCategoryMen"
  | "shopCategoryKids"
  | "shopCategoryShoes"
  | "shopCategoryAccessories"
  | "shopCategoryHome"
  | "shopCategorySale"
>

function categoryLabels(strings: CategoryStrings): Record<string, string> {
  return {
    Women: strings.shopCategoryWomen,
    Men: strings.shopCategoryMen,
    Kids: strings.shopCategoryKids,
    Shoes: strings.shopCategoryShoes,
    Accessories: strings.shopCategoryAccessories,
    Home: strings.shopCategoryHome,
    Sale: strings.shopCategorySale,
  }
}

export function displayCategoryLabel(
  category: string,
  strings: CategoryStrings = t,
): string {
  return categoryLabels(strings)[category] ?? category
}

export function categoryCollectionTitle(
  category: string | null | undefined,
  strings: CategoryStrings = t,
): string {
  if (!category?.trim()) return strings.productCatalog
  return displayCategoryLabel(category, strings)
}
