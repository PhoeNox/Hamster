import type { BaseUnit, Food, NutrientValues } from './foods';
import { scale, sum, type NutrientKey, type Totals } from './nutrients';

export type Portion = {
  foodId: string;
  name: string;
  baseUnit: BaseUnit;
  amount: number;
  per100: NutrientValues;
};

export type Entry = { id: string; kind: 'food'; time: string; portion: Portion };

export function dayOf(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function timeOf(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${dayOf(date)}T${hours}:${minutes}`;
}

export function addDays(day: string, offset: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function portionOf(food: Food, amount: number): Portion {
  const per100 = { ...food.per100 };
  return { foodId: food.id, name: food.name, baseUnit: food.baseUnit, amount, per100 };
}

export function logFood(food: Food, amount: number, time: string): Entry {
  const portion = portionOf(food, amount);
  return { id: crypto.randomUUID(), kind: 'food', time, portion };
}

export function portionTotals(portions: Portion[], tracked: NutrientKey[]): Totals {
  const values = portions.map((portion) => scale(portion.per100, portion.amount));
  return sum(values, tracked);
}

export function dayTotals(entries: Entry[], tracked: NutrientKey[]): Totals {
  const portions = entries.map((entry) => entry.portion);
  return portionTotals(portions, tracked);
}

export function foodIdsOf(entry: Entry): string[] {
  return [entry.portion.foodId];
}

export function backfill(entry: Entry, food: Food): Entry {
  const portion = backfillPortion(entry.portion, food);
  return { ...entry, portion };
}

function backfillPortion(portion: Portion, food: Food): Portion {
  if (portion.foodId !== food.id) return portion;
  const per100 = { ...food.per100, ...portion.per100 };
  return { ...portion, per100 };
}
