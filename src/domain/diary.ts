import type { BaseUnit, Food, NutrientValues } from './foods';
import { combine, scale, sum, type NutrientKey, type NutrientTotal, type Totals } from './nutrients';

export type Portion = {
  foodId: string;
  name: string;
  baseUnit: BaseUnit;
  amount: number;
  per100: NutrientValues;
};

export const occasions = ['breakfast', 'lunch', 'dinner', 'snacks'] as const;

export type Occasion = (typeof occasions)[number];

export type FoodEntry = { id: string; kind: 'food'; time: string; occasion: Occasion; portion: Portion };

export type FoodEntryDraft = Omit<FoodEntry, 'id'>;

/** `servings` counts the Servings eaten, which the Portions or Nutrients hold together. */
type MealFields = { kind: 'meal'; time: string; occasion: Occasion; name: string; servings: number };

export type MealOfFoodsDraft = MealFields & { portions: Portion[]; recipeId?: string; nutrients?: never };

/** `nutrients` holds the values of everything eaten, as entered by the user. */
export type MealOfNutrientsDraft = MealFields & { nutrients: NutrientValues; portions?: never; recipeId?: never };

export type MealDraft = MealOfFoodsDraft | MealOfNutrientsDraft;

export type MealOfFoods = MealOfFoodsDraft & { id: string };

export type MealOfNutrients = MealOfNutrientsDraft & { id: string };

export type Meal = MealOfFoods | MealOfNutrients;

export type Entry = FoodEntry | Meal;

export type EntryDraft = FoodEntryDraft | MealDraft;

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

export function timeOnDay(day: string, date: Date): string {
  const time = timeOf(date);
  return `${day}T${clockTimeOf(time)}`;
}

export function clockTimeOf(time: string): string {
  return time.slice(11);
}

export function occasionAt(time: string): Occasion {
  const clockTime = clockTimeOf(time);
  if (clockTime >= '04:00' && clockTime < '11:00') return 'breakfast';
  if (clockTime >= '11:00' && clockTime < '15:00') return 'lunch';
  if (clockTime >= '17:00' && clockTime < '22:00') return 'dinner';
  return 'snacks';
}

export function addDays(day: string, offset: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export type RelativeDay = 'yesterday' | 'today' | 'tomorrow';

export function relativeDay(day: string, today: string): RelativeDay | undefined {
  if (day === addDays(today, -1)) return 'yesterday';
  if (day === today) return 'today';
  if (day === addDays(today, 1)) return 'tomorrow';
  return undefined;
}

export function portionOf(food: Food, amount: number): Portion {
  const per100 = { ...food.per100 };
  return { foodId: food.id, name: food.name, baseUnit: food.baseUnit, amount, per100 };
}

export function logFood(food: Food, amount: number, time: string, occasion: Occasion): FoodEntryDraft {
  const portion = portionOf(food, amount);
  return { kind: 'food', time, occasion, portion };
}

export function editFoodEntry<T extends FoodEntry | FoodEntryDraft>(entry: T, amount: number, time: string, occasion: Occasion): T {
  const portion = { ...entry.portion, amount };
  return { ...entry, time, occasion, portion };
}

export function startMeal(time: string, occasion: Occasion): MealDraft {
  return { kind: 'meal', time, occasion, name: '', servings: 1, nutrients: {} };
}

export function portionTotals(portions: Portion[], tracked: NutrientKey[]): Totals {
  const values = portions.map((portion) => scale(portion.per100, portion.amount));
  return sum(values, tracked);
}

export function portionsOf(entry: EntryDraft): Portion[] {
  return entry.kind === 'food' ? [entry.portion] : (entry.portions ?? []);
}

export function entryTotals(entry: EntryDraft, tracked: NutrientKey[]): Totals {
  if (entry.kind === 'meal' && entry.nutrients) return sum([entry.nutrients], tracked);
  const portions = portionsOf(entry);
  return portionTotals(portions, tracked);
}

export function energyOf(entries: Entry[]): NutrientTotal {
  // A Meal of no Foods would otherwise turn an unknown energy into an incomplete 0.
  const counted = entries.filter((entry) => !(entry.kind === 'meal' && entry.portions?.length === 0));
  const [energy] = dayTotals(counted, ['energy']);
  return energy;
}

export function byOccasion(entries: Entry[]): { occasion: Occasion; entries: Entry[] }[] {
  return occasions.map((occasion) => {
    const ofOccasion = entries.filter((entry) => entry.occasion === occasion);
    return { occasion, entries: ofOccasion };
  });
}

export function dayTotals(entries: Entry[], tracked: NutrientKey[]): Totals {
  const ofEntries = entries.map((entry) => entryTotals(entry, tracked));
  return combine(ofEntries, tracked);
}

export function foodIdsOf(entry: Entry): string[] {
  return portionsOf(entry).map((portion) => portion.foodId);
}

export function backfill(entry: Entry, food: Food): Entry {
  if (entry.kind === 'food') {
    const portion = backfillPortion(entry.portion, food);
    return { ...entry, portion };
  }
  if (entry.nutrients) return entry;
  const portions = entry.portions.map((portion) => backfillPortion(portion, food));
  return { ...entry, portions };
}

function backfillPortion(portion: Portion, food: Food): Portion {
  if (portion.foodId !== food.id) return portion;
  const per100 = { ...food.per100, ...portion.per100 };
  return { ...portion, per100 };
}
