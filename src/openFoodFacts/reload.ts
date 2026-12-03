import { foodsToReload } from '../domain/foods';
import type { NutrientKey } from '../domain/nutrients';
import { readFood, readFoods, saveFood } from '../storage/db';
import { fetchByBarcode } from './client';
import { fillGaps } from './mapping';

// Open Food Facts allows 15 product reads per minute and may ban the IP beyond that.
const productReadInterval = 60_000 / 15;

export async function reloadTrackedNutrients(tracked: NutrientKey[]): Promise<void> {
  const foods = await readFoods();
  const toReload = foodsToReload(foods, tracked);
  for (const [index, food] of toReload.entries()) {
    if (index > 0) await pause(productReadInterval);
    const product = await fetchByBarcode(food.barcode!);
    const current = await readFood(food.id);
    if (!product || !current) continue;
    const filled = fillGaps(current, product, tracked);
    await saveFood(filled);
  }
}

function pause(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
