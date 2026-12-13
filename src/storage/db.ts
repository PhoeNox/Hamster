import { Dexie, type Table } from 'dexie';
import { backfill, foodIdsOf, occasionAt, type Entry, type EntryDraft, type MealDraft, type Occasion } from '../domain/diary';
import { findByBarcode, filterByName, foodsToReload, type Food, type FoodDraft, type ImportedFood } from '../domain/foods';
import type { NutrientKey } from '../domain/nutrients';
import { deletedFoodsOf, ingredientRecipe, logRecipe, recipeFromMeal, usagesOf, wouldCycle, type Recipe, type RecipeDraft } from '../domain/recipes';
import { defaultSettings, type Settings } from '../domain/settings';
import { targetsOn, type DailyTarget, type TargetsByNutrient } from '../domain/targets';
import { refused, stored, type Cycle, type DeletedFoods, type Gone, type UsedBy, type Written } from './written';

const settingsKey = 'settings';

type StoredEntry = Entry & { foodIds: string[] };

export const db = new Dexie('hamster') as Dexie & {
  settings: Table<Settings, string>;
  foods: Table<Food, string>;
  entries: Table<StoredEntry, string>;
  recipes: Table<Recipe, string>;
  dailyTargets: Table<DailyTarget, [string, string]>;
};

db.version(1).stores({
  settings: '',
  foods: 'id',
  entries: 'id, time, *foodIds',
  recipes: 'id',
  dailyTargets: '[nutrient+validFrom]',
});

db.version(2).upgrade((transaction) =>
  transaction
    .table<StoredEntry>('entries')
    .toCollection()
    .modify((entry, row) => {
      row.value = withOccasion(entry);
    }),
);

export function withOccasion<T extends { time: string }>(entry: T): T & { occasion: Occasion } {
  const occasion = occasionAt(entry.time);
  return { ...entry, occasion };
}

export async function readSettings(browserLanguages: readonly string[]): Promise<Settings> {
  const saved = await db.settings.get(settingsKey);
  return saved ?? defaultSettings(browserLanguages);
}

export async function saveSettings(settings: Settings): Promise<Written> {
  await db.settings.put(settings, settingsKey);
  return stored();
}

export async function saveFood(food: Food | FoodDraft): Promise<Written<Food>> {
  const id = 'id' in food ? food.id : crypto.randomUUID();
  const saved: Food = { ...food, id };
  await db.transaction('rw', db.foods, db.entries, async () => {
    await db.foods.put(saved);
    const entries = await db.entries.where('foodIds').equals(id).toArray();
    const filled = entries.map((entry) => ({ ...backfill(entry, saved), foodIds: entry.foodIds }));
    await db.entries.bulkPut(filled);
  });
  return stored(saved);
}

export async function searchFoods(query: string): Promise<Food[]> {
  const foods = await db.foods.toArray();
  return filterByName(foods, query);
}

export async function findFoodByBarcode(barcode: string): Promise<Food | undefined> {
  const foods = await db.foods.toArray();
  return findByBarcode(foods, barcode);
}

/** The Imported Foods that lack some of the `tracked` Nutrients. */
export async function readFoodsToReload(tracked: NutrientKey[]): Promise<ImportedFood[]> {
  const foods = await db.foods.toArray();
  return foodsToReload(foods, tracked);
}

/**
 * Saves `change` applied to the Food as stored now, so edits made since it was read are kept;
 * refused when the Food was deleted meanwhile.
 */
export async function updateFood(id: string, change: (current: Food) => Food): Promise<Written<Food, Gone>> {
  return db.transaction('rw', db.foods, db.entries, async () => {
    const current = await db.foods.get(id);
    if (!current) {
      const refusal: Gone = { reason: 'gone' };
      return refused(refusal);
    }
    const changed = change(current);
    return saveFood(changed);
  });
}

export async function deleteFood(id: string): Promise<Written<void, UsedBy>> {
  return db.transaction('rw', db.foods, db.recipes, async () => {
    const recipes = await db.recipes.toArray();
    const usedBy = usagesOf(id, recipes);
    if (usedBy.length > 0) {
      const refusal: UsedBy = { reason: 'usedBy', recipes: usedBy };
      return refused(refusal);
    }
    await db.foods.delete(id);
    return stored();
  });
}

export async function saveEntry(entry: Entry | EntryDraft): Promise<Written> {
  const id = 'id' in entry ? entry.id : crypto.randomUUID();
  const saved: Entry = { ...entry, id };
  const row = storedEntry(saved);
  await db.entries.put(row);
  return stored();
}

export function storedEntry(entry: Entry): StoredEntry {
  const foodIds = foodIdsOf(entry);
  return { ...entry, foodIds };
}

export async function logRecipeAsMeal(recipeId: string, servingsEaten: number, time: string, occasion: Occasion): Promise<Written> {
  return db.transaction('rw', db.foods, db.recipes, db.entries, async () => {
    const foods = await foodsById();
    const recipes = await recipesById();
    const recipe = ingredientRecipe(recipeId, recipes);
    const id = crypto.randomUUID();
    const meal = logRecipe(id, recipe, servingsEaten, foods, recipes, time, occasion);
    return saveEntry(meal);
  });
}

export async function deleteEntry(id: string): Promise<Written> {
  await db.entries.delete(id);
  return stored();
}

export async function readEntriesOfDay(day: string): Promise<Entry[]> {
  const stored = await db.entries.where('time').startsWith(day).toArray();
  return stored.map(({ foodIds, ...entry }) => entry);
}

export async function saveRecipe(recipe: Recipe | RecipeDraft): Promise<Written<void, Cycle>> {
  const id = 'id' in recipe ? recipe.id : crypto.randomUUID();
  const saved: Recipe = { ...recipe, id };
  return db.transaction('rw', db.recipes, async () => {
    const recipes = await recipesById();
    if (wouldCycle(saved, recipes)) {
      const refusal: Cycle = { reason: 'cycle' };
      return refused(refusal);
    }
    await db.recipes.put(saved);
    return stored();
  });
}

export async function saveMealAsRecipe(meal: MealDraft): Promise<Written<void, DeletedFoods>> {
  return db.transaction('rw', db.foods, db.recipes, async () => {
    const foods = await foodsById();
    const deletedFoods = deletedFoodsOf(meal, foods);
    if (deletedFoods.length > 0) {
      const refusal: DeletedFoods = { reason: 'deletedFoods', foods: deletedFoods };
      return refused(refusal);
    }
    const id = crypto.randomUUID();
    const recipe = recipeFromMeal(id, meal);
    await db.recipes.put(recipe);
    return stored();
  });
}

export async function deleteRecipe(id: string): Promise<Written<void, UsedBy>> {
  return db.transaction('rw', db.recipes, async () => {
    const recipes = await db.recipes.toArray();
    const usedBy = usagesOf(id, recipes);
    if (usedBy.length > 0) {
      const refusal: UsedBy = { reason: 'usedBy', recipes: usedBy };
      return refused(refusal);
    }
    await db.recipes.delete(id);
    return stored();
  });
}

export async function searchRecipes(query: string): Promise<Recipe[]> {
  const recipes = await db.recipes.toArray();
  return filterByName(recipes, query);
}

export async function foodsById(): Promise<Map<string, Food>> {
  const foods = await db.foods.toArray();
  const pairs = foods.map((food): [string, Food] => [food.id, food]);
  return new Map(pairs);
}

export async function recipesById(): Promise<Map<string, Recipe>> {
  const recipes = await db.recipes.toArray();
  const pairs = recipes.map((recipe): [string, Recipe] => [recipe.id, recipe]);
  return new Map(pairs);
}

/** Stores the Daily Target, replacing the one of the same Nutrient and day. */
export async function saveDailyTarget(target: DailyTarget): Promise<Written> {
  await db.dailyTargets.put(target);
  return stored();
}

export async function readTargetsOn(day: string): Promise<TargetsByNutrient> {
  const targets = await db.dailyTargets.toArray();
  return targetsOn(day, targets);
}
