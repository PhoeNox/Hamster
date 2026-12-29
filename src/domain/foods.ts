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

export type FoodDraft = Omit<Food, 'id'>;

export function customFoodDraft(barcode?: string): FoodDraft {
  return { name: '', baseUnit: 'g', per100: {}, servings: [], barcode, source: 'custom' };
}

export type EnteredValues =Partial<Record<NutrientKey, number | null>>;

export function knownValues(entered: EnteredValues): NutrientValues {
  const known = Object.entries(entered).filter(([, value]) => value != null);
  return Object.fromEntries(known);
}

/** Rounds a calculated value to the two decimals an entered value keeps. */
export function roundEntered(value: number): number {
  return Math.round(value * 100) / 100;
}

export function rescaleValues<T extends EnteredValues>(entered: T, fromAmount: number, toAmount: number): T {
  const rescaled = Object.entries(entered).map(([key, value]) => {
    if (value == null) return [key, value];
    const exact = (value * toAmount) / fromAmount;
    return [key, roundEntered(exact)];
  });
  return Object.fromEntries(rescaled);
}

export function filterByName<T extends { name: string }>(items: T[], query: string): T[] {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const matching = items.filter((item) => {
    const name = item.name.toLocaleLowerCase();
    return words.every((word) => name.includes(word));
  });
  return matching.sort((a, b) => a.name.localeCompare(b.name));
}

export function missingNutrients(food: Food, tracked: NutrientKey[]): NutrientKey[] {
  return tracked.filter((key) => food.per100[key] === undefined);
}

export type ImportedFood = Food & { barcode: string };

export function foodsToReload(foods: Food[], tracked: NutrientKey[]): ImportedFood[] {
  return foods.filter((food): food is ImportedFood => {
    const imported = food.source === 'openFoodFacts' && Boolean(food.barcode);
    return imported && missingNutrients(food, tracked).length > 0;
  });
}

export function findByBarcode(foods: Food[], barcode: string): Food | undefined {
  const wanted = normalizeBarcode(barcode);
  return foods.find((food) => food.barcode !== undefined && normalizeBarcode(food.barcode) === wanted);
}

// Same rule as the Open Food Facts server, so a scanned UPC-A finds the EAN-13 it stores.
function normalizeBarcode(barcode: string): string {
  const significant = barcode.trim().replace(/^0+/, '');
  const ean13 = significant.padStart(13, '0');
  return ean13.startsWith('00000') ? ean13.slice(5) : ean13;
}
