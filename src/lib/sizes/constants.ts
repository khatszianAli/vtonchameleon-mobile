import type { GarmentCategory } from "@/lib/types/vton"

export const CUSTOM_SIZE_VALUE = "__custom__"

export const CLOTHING_SIZE_OPTIONS = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
] as const

export const SHOE_SIZE_OPTIONS = [
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
  "42",
  "43",
  "44",
  "45",
] as const

export type DefaultSizeField = "default_size_top" | "default_size_bottom" | "default_size_shoes"

export function defaultSizeFieldForGarment(
  garmentCategory: GarmentCategory,
  shopCategory: string,
): DefaultSizeField | null {
  if (shopCategory.trim().toLowerCase() === "shoes") {
    return "default_size_shoes"
  }
  if (garmentCategory === "bottoms") {
    return "default_size_bottom"
  }
  if (garmentCategory === "tops" || garmentCategory === "one-pieces") {
    return "default_size_top"
  }
  return "default_size_top"
}

export function sizeOptionsForProduct(
  garmentCategory: GarmentCategory,
  shopCategory: string,
): readonly string[] {
  if (shopCategory.trim().toLowerCase() === "shoes") {
    return SHOE_SIZE_OPTIONS
  }
  return CLOTHING_SIZE_OPTIONS
}

export function measurementKindForProduct(
  garmentCategory: GarmentCategory,
  shopCategory: string,
): "tops" | "bottoms" | "shoes" {
  if (shopCategory.trim().toLowerCase() === "shoes") {
    return "shoes"
  }
  if (garmentCategory === "bottoms") {
    return "bottoms"
  }
  return "tops"
}

export const MEASUREMENT_TOOLTIPS = {
  length:
    "Lay the garment flat, smooth out folds, and measure from the top of the shoulder to the hem along the back.",
  chest:
    "Measure half chest width: fold the garment in half along the seam, measure armpit to armpit, then multiply by 2.",
  waist:
    "Measure the width at the waistline while laid flat (edge to edge) without stretching the fabric.",
  garmentLength:
    "For pants and skirts, measure from the waistband to the hem; for skirts you may measure along the front or side seam—note which in the listing.",
  insole:
    "Remove the insole or measure the inner length of the shoe from heel to toe with a tape measure.",
} as const
