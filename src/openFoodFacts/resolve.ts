import type { Food, FoodDraft } from '../domain/foods';
import type { NutrientKey } from '../domain/nutrients';
import type { Language } from '../domain/settings';
import { findFoodByBarcode } from '../storage/db';
import { fetchByBarcode } from './client';
import { toFoodDraft } from './mapping';

export type BarcodeResolution =
  | { kind: 'stored'; food: Food }
  | { kind: 'imported'; draft: FoodDraft }
  | { kind: 'unknown' }
  | { kind: 'failed' };

// Resolves a barcode and hands a stored Food or an imported Draft on to the caller;
// it returns only what it could not resolve.
export type Resolve = (barcode: string) => Promise<'unknown' | 'failed' | undefined>;

export async function resolveBarcode(barcode: string, tracked: NutrientKey[], language: Language): Promise<BarcodeResolution> {
  const food = await findFoodByBarcode(barcode);
  if (food) return { kind: 'stored', food };
  try {
    const product = await fetchByBarcode(barcode);
    if (!product) return { kind: 'unknown' };
    const draft = toFoodDraft(product, tracked, language);
    return { kind: 'imported', draft };
  } catch (error) {
    console.error(error);
    return { kind: 'failed' };
  }
}
