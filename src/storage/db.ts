import { Dexie, type Table } from 'dexie';
import { defaultSettings, type Settings } from '../domain/settings';

const settingsKey = 'settings';

export const db = new Dexie('libre-food-tracker') as Dexie & {
  settings: Table<Settings, string>;
};

db.version(1).stores({
  settings: '',
});

export async function readSettings(browserLanguages: readonly string[]): Promise<Settings> {
  const saved = await db.settings.get(settingsKey);
  return saved ?? defaultSettings(browserLanguages);
}

export async function saveSettings(settings: Settings): Promise<void> {
  await db.settings.put(settings, settingsKey);
}
