import type { NutrientKey } from '../domain/nutrients';
import { readFoodsToReload, updateFood } from '../storage/db';
import { fetchByBarcode } from './client';
import { fillGaps } from './mapping';

// Open Food Facts allows 15 product reads per minute and may ban the IP beyond that.
const productReadInterval = 60_000 / 15;

export async function reloadTrackedNutrients(tracked: NutrientKey[]): Promise<void> {
  const toReload = await readFoodsToReload(tracked);
  for (const [index, food] of toReload.entries()) {
    if (index > 0) await pause(productReadInterval);
    const product = await fetchByBarcode(food.barcode);
    if (!product) continue;
    await updateFood(food.id, (current) => fillGaps(current, product, tracked));
  }
}

function pause(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
