import { describe, expect, it } from 'vitest';
import type { Entry } from '../domain/diary';
import type { Food } from '../domain/foods';
import { readEntriesOfDay, readSettings, saveEntry, saveFood, saveSettings, searchFoods } from '../storage/db';
import { exportAll, importAll } from './backup';

const bread: Food = { id: 'bread', name: 'Bread', baseUnit: 'g', per100: { energy: 250 }, servings: [], source: 'custom' };
const breakfast: Entry = {
  id: 'breakfast',
  kind: 'food',
  time: '2026-12-03T08:00',
  portion: { foodId: 'bread', name: 'Bread', baseUnit: 'g', amount: 80, per100: { energy: 250 } },
};
const germanSettings = { trackedNutrients: ['energy' as const], language: 'de' as const };

type Backup = { tables: Record<string, unknown> };

function withTable(backup: Backup, name: string, rows: unknown): string {
  const tables = { ...backup.tables, [name]: rows };
  const changed = { ...backup, tables };
  return JSON.stringify(changed);
}

describe('backup', () => {
  it('restores exactly the exported data, replacing what was added since', async () => {
    await saveFood(bread);
    await saveEntry(breakfast);
    await saveSettings(germanSettings);
    const backup = await exportAll();

    const milk: Food = { id: 'milk', name: 'Milk', baseUnit: 'ml', per100: {}, servings: [], source: 'custom' };
    await saveFood(milk);
    await saveEntry({ ...breakfast, id: 'lunch', time: '2026-12-03T12:00' });
    await saveSettings({ ...germanSettings, language: 'en' });

    await importAll(backup);

    const foods = await searchFoods('');
    const entries = await readEntriesOfDay('2026-12-03');
    const settings = await readSettings(['en']);
    expect(foods).toEqual([bread]);
    expect(entries).toEqual([breakfast]);
    expect(settings).toEqual(germanSettings);
  });

  it.each([
    ['not JSON', () => '{'],
    ['JSON of another kind', () => '{"foods": []}'],
    ['a missing table', (backup: Backup) => withTable(backup, 'foods', undefined)],
    ['a table that is not an array', (backup: Backup) => withTable(backup, 'foods', {})],
    ['a row without its key', (backup: Backup) => withTable(backup, 'foods', [{ name: 'Bread' }])],
  ])('rejects %s without changing data', async (_, corrupt) => {
    await saveFood(bread);
    const before = await exportAll();
    const beforeText = await before.text();
    const valid = JSON.parse(beforeText) as Backup;
    const text = corrupt(valid);
    const file = new Blob([text]);

    await expect(importAll(file)).rejects.toThrow();

    const after = await exportAll();
    const afterText = await after.text();
    expect(afterText).toBe(beforeText);
  });
});
