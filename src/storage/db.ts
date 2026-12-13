import { Dexie, type Table } from 'dexie';
import { backfill, foodIdsOf, logFood, occasionAt, type Entry, type MealDraft, type Occasion } from '../domain/diary';
import { findByBarcode, filterByName, type Food, type FoodDraft } from '../domain/foods';
import { deletedFoodsOf, ingredientRecipe, logRecipe, recipeFromMeal, usagesOf, wouldCycle, type Recipe, type RecipeDraft } from '../domain/recipes';
import { defaultSettings, type Settings } from '../domain/settings';
import { targetsOn, type DailyTarget, type TargetsByNutrient } from '../domain/targets';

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

export async function saveSettings(settings: Settings): Promise<void> {
  await db.settings.put(settings, settingsKey);
}

export async function saveFood(food: Food | FoodDraft): Promise<Food> {
  const id = 'id' in food ? food.id : crypto.randomUUID();
  const saved: Food = { ...food, id };
  await db.transaction('rw', db.foods, db.entries, async () => {
    await db.foods.put(saved);
    const entries = await db.entries.where('foodIds').equals(id).toArray();
    const filled = entries.map((entry) => ({ ...backfill(entry, saved), foodIds: entry.foodIds }));
    await db.entries.bulkPut(filled);
  });
  return saved;
}

export async function searchFoods(query: string): Promise<Food[]> {
  const foods = await db.foods.toArray();
  return filterByName(foods, query);
}

export async function findFoodByBarcode(barcode: string): Promise<Food | undefined> {
  const foods = await db.foods.toArray();
  return findByBarcode(foods, barcode);
}

export async function readFoods(): Promise<Food[]> {
  return db.foods.toArray();
}

export async function readFood(id: string): Promise<Food | undefined> {
  return db.foods.get(id);
}

export async function deleteFood(id: string): Promise<{ blockedBy: Recipe[] }> {
  return db.transaction('rw', db.foods, db.recipes, async () => {
    const recipes = await db.recipes.toArray();
    const blockedBy = usagesOf(id, recipes);
    if (blockedBy.length === 0) await db.foods.delete(id);
    return { blockedBy };
  });
}

export async function saveEntry(entry: Entry | MealDraft): Promise<void> {
  const id = 'id' in entry ? entry.id : crypto.randomUUID();
  const saved: Entry = { ...entry, id };
  const stored = storedEntry(saved);
  await db.entries.put(stored);
}

export function storedEntry(entry: Entry): StoredEntry {
  const foodIds = foodIdsOf(entry);
  return { ...entry, foodIds };
}

export async function logFoodEntry(food: Food, amount: number, time: string, occasion: Occasion): Promise<void> {
  const id = crypto.randomUUID();
  const entry = logFood(id, food, amount, time, occasion);
  await saveEntry(entry);
}

export async function logRecipeAsMeal(recipeId: string, servingsEaten: number, time: string, occasion: Occasion): Promise<void> {
  await db.transaction('rw', db.foods, db.recipes, db.entries, async () => {
    const foods = await foodsById();
    const recipes = await recipesById();
    const recipe = ingredientRecipe(recipeId, recipes);
    const id = crypto.randomUUID();
    const meal = logRecipe(id, recipe, servingsEaten, foods, recipes, time, occasion);
    await saveEntry(meal);
  });
}

export async function deleteEntry(id: string): Promise<void> {
  await db.entries.delete(id);
}

export async function readEntriesOfDay(day: string): Promise<Entry[]> {
  const stored = await db.entries.where('time').startsWith(day).toArray();
  return stored.map(({ foodIds, ...entry }) => entry);
}

export async function saveRecipe(recipe: Recipe | RecipeDraft): Promise<{ cycle: boolean }> {
  const id = 'id' in recipe ? recipe.id : crypto.randomUUID();
  const saved: Recipe = { ...recipe, id };
  return db.transaction('rw', db.recipes, async () => {
    const recipes = await recipesById();
    const cycle = wouldCycle(saved, recipes);
    if (!cycle) await db.recipes.put(saved);
    return { cycle };
  });
}

export async function saveMealAsRecipe(meal: MealDraft): Promise<{ deletedFoods: string[] }> {
  return db.transaction('rw', db.foods, db.recipes, async () => {
    const foods = await foodsById();
    const deletedFoods = deletedFoodsOf(meal, foods);
    if (deletedFoods.length > 0) return { deletedFoods };
    const id = crypto.randomUUID();
    const recipe = recipeFromMeal(id, meal);
    await db.recipes.put(recipe);
    return { deletedFoods };
  });
}

export async function deleteRecipe(id: string): Promise<{ blockedBy: Recipe[] }> {
  return db.transaction('rw', db.recipes, async () => {
    const recipes = await db.recipes.toArray();
    const blockedBy = usagesOf(id, recipes);
    if (blockedBy.length === 0) await db.recipes.delete(id);
    return { blockedBy };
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

export async function saveDailyTarget(target: DailyTarget): Promise<void> {
  await db.dailyTargets.put(target);
}

export async function readDailyTargets(): Promise<DailyTarget[]> {
  return db.dailyTargets.toArray();
}

export async function readTargetsOn(day: string): Promise<TargetsByNutrient> {
  const targets = await readDailyTargets();
  return targetsOn(day, targets);
}
