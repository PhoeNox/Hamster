import type { NutrientValues } from './foods';

export type NutrientUnit = 'kcal' | 'g' | 'mg' | 'µg';

// offKey is the Open Food Facts nutriment key; its `_100g` values are in grams for every mass unit.
export const nutrientCatalog = {
  energy: { unit: 'kcal', offKey: 'energy-kcal' },
  protein: { unit: 'g', offKey: 'proteins' },
  fat: { unit: 'g', offKey: 'fat' },
  saturatedFat: { unit: 'g', offKey: 'saturated-fat' },
  monounsaturatedFat: { unit: 'g', offKey: 'monounsaturated-fat' },
  polyunsaturatedFat: { unit: 'g', offKey: 'polyunsaturated-fat' },
  transFat: { unit: 'g', offKey: 'trans-fat' },
  cholesterol: { unit: 'mg', offKey: 'cholesterol' },
  carbohydrates: { unit: 'g', offKey: 'carbohydrates' },
  sugars: { unit: 'g', offKey: 'sugars' },
  addedSugars: { unit: 'g', offKey: 'added-sugars' },
  fibre: { unit: 'g', offKey: 'fiber' },
  salt: { unit: 'g', offKey: 'salt' },
  sodium: { unit: 'mg', offKey: 'sodium' },
  potassium: { unit: 'mg', offKey: 'potassium' },
  calcium: { unit: 'mg', offKey: 'calcium' },
  magnesium: { unit: 'mg', offKey: 'magnesium' },
  phosphorus: { unit: 'mg', offKey: 'phosphorus' },
  iron: { unit: 'mg', offKey: 'iron' },
  zinc: { unit: 'mg', offKey: 'zinc' },
  iodine: { unit: 'µg', offKey: 'iodine' },
  vitaminA: { unit: 'µg', offKey: 'vitamin-a' },
  vitaminD: { unit: 'µg', offKey: 'vitamin-d' },
  vitaminE: { unit: 'mg', offKey: 'vitamin-e' },
  vitaminK: { unit: 'µg', offKey: 'vitamin-k' },
  vitaminC: { unit: 'mg', offKey: 'vitamin-c' },
  vitaminB1: { unit: 'mg', offKey: 'vitamin-b1' },
  vitaminB2: { unit: 'mg', offKey: 'vitamin-b2' },
  vitaminB3: { unit: 'mg', offKey: 'vitamin-pp' },
  vitaminB6: { unit: 'mg', offKey: 'vitamin-b6' },
  folate: { unit: 'µg', offKey: 'vitamin-b9' },
  vitaminB12: { unit: 'µg', offKey: 'vitamin-b12' },
} as const satisfies Record<string, { unit: NutrientUnit; offKey: string }>;

export type NutrientKey = keyof typeof nutrientCatalog;

export const nutrientKeys = Object.keys(nutrientCatalog) as NutrientKey[];

export const macronutrients: NutrientKey[] = ['protein', 'fat', 'carbohydrates'];

export function scale(per100: NutrientValues, amount: number): NutrientValues {
  const scaled = Object.entries(per100).map(([key, value]) => [key, (value * amount) / 100]);
  return Object.fromEntries(scaled);
}

export type Totals = { total: NutrientValues; missing: Partial<Record<NutrientKey, number>> };

export function sum(values: NutrientValues[], keys: NutrientKey[]): Totals {
  const total: NutrientValues = {};
  const missing: Totals['missing'] = {};
  for (const key of keys) {
    const known = values.map((value) => value[key]).filter((value) => value !== undefined);
    total[key] = known.reduce((a, b) => a + b, 0);
    missing[key] = values.length - known.length;
  }
  return { total, missing };
}

export function combine(parts: Totals[], keys: NutrientKey[]): Totals {
  const total: NutrientValues = {};
  const missing: Totals['missing'] = {};
  for (const key of keys) {
    total[key] = parts.reduce((subtotal, part) => subtotal + (part.total[key] ?? 0), 0);
    missing[key] = parts.filter((part) => (part.missing[key] ?? 0) > 0).length;
  }
  return { total, missing };
}
