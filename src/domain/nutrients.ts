import type { NutrientValues } from './foods';

export type NutrientUnit = 'kcal' | 'g' | 'mg' | 'µg';

export const nutrientGroups = ['energyAndMacronutrients', 'fats', 'sugarsAndFibre', 'minerals', 'vitamins'] as const;

export type NutrientGroup = (typeof nutrientGroups)[number];

// offKey is the Open Food Facts nutriment key; its `_100g` values are in grams for every mass unit.
export const nutrientCatalog = {
  energy: { unit: 'kcal', offKey: 'energy-kcal', group: 'energyAndMacronutrients' },
  protein: { unit: 'g', offKey: 'proteins', group: 'energyAndMacronutrients' },
  fat: { unit: 'g', offKey: 'fat', group: 'energyAndMacronutrients' },
  saturatedFat: { unit: 'g', offKey: 'saturated-fat', group: 'fats' },
  monounsaturatedFat: { unit: 'g', offKey: 'monounsaturated-fat', group: 'fats' },
  polyunsaturatedFat: { unit: 'g', offKey: 'polyunsaturated-fat', group: 'fats' },
  transFat: { unit: 'g', offKey: 'trans-fat', group: 'fats' },
  cholesterol: { unit: 'mg', offKey: 'cholesterol', group: 'fats' },
  carbohydrates: { unit: 'g', offKey: 'carbohydrates', group: 'energyAndMacronutrients' },
  sugars: { unit: 'g', offKey: 'sugars', group: 'sugarsAndFibre' },
  addedSugars: { unit: 'g', offKey: 'added-sugars', group: 'sugarsAndFibre' },
  fibre: { unit: 'g', offKey: 'fiber', group: 'sugarsAndFibre' },
  salt: { unit: 'g', offKey: 'salt', group: 'minerals' },
  sodium: { unit: 'mg', offKey: 'sodium', group: 'minerals' },
  potassium: { unit: 'mg', offKey: 'potassium', group: 'minerals' },
  calcium: { unit: 'mg', offKey: 'calcium', group: 'minerals' },
  magnesium: { unit: 'mg', offKey: 'magnesium', group: 'minerals' },
  phosphorus: { unit: 'mg', offKey: 'phosphorus', group: 'minerals' },
  iron: { unit: 'mg', offKey: 'iron', group: 'minerals' },
  zinc: { unit: 'mg', offKey: 'zinc', group: 'minerals' },
  iodine: { unit: 'µg', offKey: 'iodine', group: 'minerals' },
  vitaminA: { unit: 'µg', offKey: 'vitamin-a', group: 'vitamins' },
  vitaminD: { unit: 'µg', offKey: 'vitamin-d', group: 'vitamins' },
  vitaminE: { unit: 'mg', offKey: 'vitamin-e', group: 'vitamins' },
  vitaminK: { unit: 'µg', offKey: 'vitamin-k', group: 'vitamins' },
  vitaminC: { unit: 'mg', offKey: 'vitamin-c', group: 'vitamins' },
  vitaminB1: { unit: 'mg', offKey: 'vitamin-b1', group: 'vitamins' },
  vitaminB2: { unit: 'mg', offKey: 'vitamin-b2', group: 'vitamins' },
  vitaminB3: { unit: 'mg', offKey: 'vitamin-pp', group: 'vitamins' },
  vitaminB6: { unit: 'mg', offKey: 'vitamin-b6', group: 'vitamins' },
  folate: { unit: 'µg', offKey: 'vitamin-b9', group: 'vitamins' },
  vitaminB12: { unit: 'µg', offKey: 'vitamin-b12', group: 'vitamins' },
} as const satisfies Record<string, { unit: NutrientUnit; offKey: string; group: NutrientGroup }>;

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
