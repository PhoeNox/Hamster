import type { NutrientKey } from './nutrients';

export type NutrientValues = Partial<Record<NutrientKey, number>>;
export type BaseUnit = 'g' | 'ml';
export type Serving = { name: string; amount: number };

export type Food = {
  id: string;
  name: string;
  baseUnit: BaseUnit;
  per100: NutrientValues;
  servings: Serving[];
  barcode?: string;
  source: 'custom' | 'openFoodFacts';
};

export type EnteredValues = Partial<Record<NutrientKey, number | null>>;

export function knownValues(entered: EnteredValues): NutrientValues {
  const known = Object.entries(entered).filter(([, value]) => value != null);
  return Object.fromEntries(known);
}

export function searchByName(foods: Food[], query: string): Food[] {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const matching = foods.filter((food) => {
    const name = food.name.toLocaleLowerCase();
    return words.every((word) => name.includes(word));
  });
  return matching.sort((a, b) => a.name.localeCompare(b.name));
}

export function missingNutrients(food: Food, tracked: NutrientKey[]): NutrientKey[] {
  return tracked.filter((key) => food.per100[key] === undefined);
}
