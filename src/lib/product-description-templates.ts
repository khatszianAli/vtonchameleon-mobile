export type DescriptionTemplateLang = "RU" | "KG" | "EN"

export const DESCRIPTION_TEMPLATE_LANGS: {
  value: DescriptionTemplateLang
  label: string
}[] = [
  { value: "RU", label: "RU" },
  { value: "KG", label: "KG" },
  { value: "EN", label: "EN" },
]

const TEMPLATES: Record<DescriptionTemplateLang, string> = {
  RU: `О товаре
• Материал:
• Посадка:
• Инструкция по уходу:
• Особенности стиля:

Детали
Укажите размерную сетку, доступные цвета и условия доставки.`,

  KG: `Товар жөнүндө
• Материалы:
• Конгонү (Посадка):
• Күтүү инструкциясы:
• Стиль өзгөчөлүктөрү:

Деталдар
Өлчөмдөр, түстөр жана жеткирүү шарттарын кошуңуз.`,

  EN: `Highlights
• Material:
• Fit:
• Care Instructions:
• Style Notes:

Details
Add sizing, color variants, and delivery notes for your buyers.`,
}

export function getDescriptionTemplate(lang: DescriptionTemplateLang): string {
  return TEMPLATES[lang]
}
