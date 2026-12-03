import { Dexie, type Table } from 'dexie';
import { backfill, foodIdsOf, type Entry } from '../domain/diary';
import { findByBarcode, searchByName, type Food } from '../domain/foods';
import { defaultSettings, type Settings } from '../domain/settings';

const settingsKey = 'settings';

type StoredEntry = Entry & { foodIds: string[] };

export const db = new Dexie('libre-food-tracker') as Dexie & {
  settings: Table<Settings, string>;
  foods: Table<Food, string>;
  entries: Table<StoredEntry, string>;
};

db.version(1).stores({
  settings: '',
  foods: 'id',
  entries: 'id, time, *foodIds',
});

export async function readSettings(browserLanguages: readonly string[]): Promise<Settings> {
  const saved = await db.settings.get(settingsKey);
  return saved ?? defaultSettings(browserLanguages);
}

export async function saveSettings(settings: Settings): Promise<void> {
  await db.settings.put(settings, settingsKey);
}

export async function saveFood(food: Food): Promise<void> {
  await db.transaction('rw', db.foods, db.entries, async () => {
    await db.foods.put(food);
    const entries = await db.entries.where('foodIds').equals(food.id).toArray();
    const filled = entries.map((entry) => ({ ...backfill(entry, food), foodIds: entry.foodIds }));
    await db.entries.bulkPut(filled);
  });
}

export async function searchFoods(query: string): Promise<Food[]> {
  const foods = await db.foods.toArray();
  return searchByName(foods, query);
}

export async function findFoodByBarcode(barcode: string): Promise<Food | undefined> {
  const foods = await db.foods.toArray();
  return findByBarcode(foods, barcode);
}

export async function readFood(id: string): Promise<Food | undefined> {
  return db.foods.get(id);
}

export async function saveEntry(entry: Entry): Promise<void> {
  const foodIds = foodIdsOf(entry);
  await db.entries.put({ ...entry, foodIds });
}

export async function deleteEntry(id: string): Promise<void> {
  await db.entries.delete(id);
}

export async function readEntriesOfDay(day: string): Promise<Entry[]> {
  const stored = await db.entries.where('time').startsWith(day).toArray();
  return stored.map(({ foodIds, ...entry }) => entry);
}
