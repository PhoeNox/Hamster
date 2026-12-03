import { Dexie, type Table } from 'dexie';
import type { Entry } from '../domain/diary';
import { searchByName, type Food } from '../domain/foods';
import { defaultSettings, type Settings } from '../domain/settings';

const settingsKey = 'settings';

export const db = new Dexie('libre-food-tracker') as Dexie & {
  settings: Table<Settings, string>;
  foods: Table<Food, string>;
  entries: Table<Entry, string>;
};

db.version(1).stores({
  settings: '',
  foods: 'id',
  entries: 'id, time',
});

export async function readSettings(browserLanguages: readonly string[]): Promise<Settings> {
  const saved = await db.settings.get(settingsKey);
  return saved ?? defaultSettings(browserLanguages);
}

export async function saveSettings(settings: Settings): Promise<void> {
  await db.settings.put(settings, settingsKey);
}

export async function saveFood(food: Food): Promise<void> {
  await db.foods.put(food);
}

export async function searchFoods(query: string): Promise<Food[]> {
  const foods = await db.foods.toArray();
  return searchByName(foods, query);
}

export async function readFood(id: string): Promise<Food | undefined> {
  return db.foods.get(id);
}

export async function saveEntry(entry: Entry): Promise<void> {
  await db.entries.put(entry);
}

export async function deleteEntry(id: string): Promise<void> {
  await db.entries.delete(id);
}

export async function readEntriesOfDay(day: string): Promise<Entry[]> {
  return db.entries.where('time').startsWith(day).toArray();
}
