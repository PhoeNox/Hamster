import { describe, expect, it } from 'vitest';
import type { Entry } from '../domain/diary';
import type { Food } from '../domain/foods';
import { readEntriesOfDay, readSettings, saveEntry, saveFood, saveSettings, searchFoods } from './db';
import { exportAll, importAll } from './backup';

const bread: Food = { id: 'bread', name: 'Bread', baseUnit: 'g', per100: { energy: 250 }, servings: [], source: 'custom' };
const breakfast: Entry = {
  id: 'breakfast',
  kind: 'food',
  time: '2026-12-03T08:00',
  occasion: 'snacks',
  portion: { foodId: 'bread', name: 'Bread', baseUnit: 'g', amount: 80, per100: { energy: 250 } },
};
const canteenLunch: Entry = {
  id: 'canteen',
  kind: 'meal',
  time: '2026-12-03T12:30',
  occasion: 'lunch',
  name: 'Canteen',
  servings: 1,
  nutrients: { energy: 650, protein: 30 },
};
const germanSettings = { trackedNutrients: ['energy' as const], language: 'de' as const };

type Backup = { version: number; tables: Record<string, unknown> };

function withTable(backup: Backup, name: string, rows: unknown): string {
  const tables = { ...backup.tables, [name]: rows };
  const changed = { ...backup, tables };
  return JSON.stringify(changed);
}

describe('backup', () => {
  it('restores exactly the exported data, replacing what was added since', async () => {
    await saveFood(bread);
    await saveEntry(breakfast);
    await saveEntry(canteenLunch);
    await saveSettings(germanSettings);
    const backup = await exportAll();

    const milk: Food = { id: 'milk', name: 'Milk', baseUnit: 'ml', per100: {}, servings: [], source: 'custom' };
    await saveFood(milk);
    await saveEntry({ ...breakfast, id: 'lunch', time: '2026-12-03T12:00' });
    await saveSettings({ ...germanSettings, language: 'en' });

    const written = await importAll(backup);

    expect(written).toEqual({ ok: true, value: undefined });
    const foods = await searchFoods('');
    const entries = await readEntriesOfDay('2026-12-03');
    const settings = await readSettings(['en']);
    expect(foods).toEqual([bread]);
    expect(entries).toEqual([breakfast, canteenLunch]);
    expect(settings).toEqual(germanSettings);
  });

  it('gives Entries of a backup from before Occasions the Occasion of their clock time, and its Meals one Serving', async () => {
    await saveEntry(breakfast);
    const exported = await exportAll();
    const exportedText = await exported.text();
    const current = JSON.parse(exportedText) as Backup;
    const { occasion: _, ...withoutOccasion } = breakfast;
    const { occasion: __, servings: ___, ...canteenBefore } = canteenLunch;
    const entries = [
      { ...withoutOccasion, foodIds: ['bread'] },
      { ...canteenBefore, foodIds: [] },
    ];
    const tables = { ...current.tables, entries };
    const older = { ...current, version: 1, tables };
    const olderText = JSON.stringify(older);
    const file = new Blob([olderText]);

    await importAll(file);

    const imported = await readEntriesOfDay('2026-12-03');
    expect(imported).toEqual([{ ...breakfast, occasion: 'breakfast' }, canteenLunch]);
  });

  it('lets a Food saved after import fill the gaps of its imported Entries', async () => {
    await saveEntry(breakfast);
    const exported = await exportAll();
    const exportedText = await exported.text();
    const current = JSON.parse(exportedText) as Backup;
    const text = withTable(current, 'entries', [{ ...breakfast, foodIds: [] }]);
    const file = new Blob([text]);
    await importAll(file);

    const breadWithProtein = { ...bread, per100: { energy: 250, protein: 9 } };
    await saveFood(breadWithProtein);

    const [entry] = await readEntriesOfDay('2026-12-03');
    const portion = { ...breakfast.portion, per100: { energy: 250, protein: 9 } };
    expect(entry).toEqual({ ...breakfast, portion });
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

    const written = await importAll(file);

    expect(written).toEqual({ ok: false, refusal: { reason: 'notABackup' } });

    const after = await exportAll();
    const afterText = await after.text();
    expect(afterText).toBe(beforeText);
  });
});
