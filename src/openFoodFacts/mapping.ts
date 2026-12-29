import type { BaseUnit, Food, FoodDraft, NutrientValues, Serving } from '../domain/foods';
import { nutrientCatalog, type NutrientKey, type NutrientUnit } from '../domain/nutrients';
import type { Language } from '../domain/settings';

export type OffProduct = {
  code: string;
  product_name?: string;
  product_name_en?: string;
  product_name_de?: string;
  generic_name?: string;
  generic_name_en?: string;
  generic_name_de?: string;
  quantity?: string;
  product_quantity_unit?: string;
  serving_size?: string;
  serving_quantity?: number | string;
  serving_quantity_unit?: string;
  nutriments?: Record<string, number | string>;
};

// Open Food Facts gives energy in kcal and every mass in grams.
const factorFromOff: Record<NutrientUnit, number> = { kcal: 1, g: 1, mg: 1_000, µg: 1_000_000 };
const kilojoulesPerKilocalorie = 4.184;

export function toFoodDraft(product: OffProduct, tracked: NutrientKey[], language: Language): FoodDraft {
  const baseUnit = baseUnitOf(product);
  return {
    name: productName(product, language),
    baseUnit,
    per100: per100Of(product, tracked),
    servings: servingsOf(product, baseUnit),
    barcode: product.code,
    source: 'openFoodFacts',
  };
}

export function fillGaps(food: Food, product: OffProduct, tracked: NutrientKey[]): Food {
  const fetched = per100Of(product, tracked);
  const per100 = { ...fetched, ...food.per100 };
  return { ...food, per100 };
}

export function productName(product: OffProduct, language: Language): string {
  return nameOf(product, language) ?? product.code;
}

export function hasName(product: OffProduct, language: Language): boolean {
  return nameOf(product, language) !== undefined;
}

function nameOf(product: OffProduct, language: Language): string | undefined {
  const candidates = [
    product[`product_name_${language}`],
    product[`generic_name_${language}`],
    product.product_name,
    product.generic_name,
    product.product_name_en,
  ];
  const names = candidates.map((name) => name?.trim());
  return names.find(Boolean);
}

function baseUnitOf(product: OffProduct): BaseUnit {
  const unit = product.product_quantity_unit ?? product.serving_quantity_unit;
  return unit === 'ml' ? 'ml' : 'g';
}

function per100Of(product: OffProduct, tracked: NutrientKey[]): NutrientValues {
  const nutriments = product.nutriments ?? {};
  const known = tracked.flatMap((key) => {
    const value = valuePer100(nutriments, key);
    return value === undefined ? [] : [[key, value]];
  });
  return Object.fromEntries(known);
}

function valuePer100(nutriments: Record<string, number | string>, key: NutrientKey): number | undefined {
  const { unit, offKey } = nutrientCatalog[key];
  const value = nutriments[`${offKey}_100g`];
  if (typeof value === 'number') {
    const converted = value * factorFromOff[unit];
    const rounded = converted.toPrecision(12);
    return Number(rounded);
  }
  const kilojoules = nutriments['energy-kj_100g'];
  if (key === 'energy' && typeof kilojoules === 'number') return kilojoules / kilojoulesPerKilocalorie;
  return undefined;
}

function servingsOf(product: OffProduct, baseUnit: BaseUnit): Serving[] {
  const amount = Number(product.serving_quantity);
  const readable = amount > 0 && product.serving_quantity_unit === baseUnit;
  if (!readable) return [];
  const label = product.serving_size?.split('(')[0].trim();
  const name = label || `${amount} ${baseUnit}`;
  return [{ name, amount }];
}
