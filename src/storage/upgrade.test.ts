import { Dexie } from 'dexie';
import { expect, it } from 'vitest';
import { readEntriesOfDay } from './db';

it('gives Entries stored before Occasions existed the Occasion of their clock time', async () => {
  const portion = { foodId: 'bread', name: 'Bread', baseUnit: 'g', amount: 80, per100: { energy: 250 } };
  const lateSnack = { id: 'late', kind: 'food', time: '2026-12-03T23:00', portion, foodIds: ['bread'] };
  const breakfast = { id: 'breakfast', kind: 'food', time: '2026-12-03T08:00', portion, foodIds: ['bread'] };
  const before = new Dexie('hamster');
  before.version(1).stores({ settings: '', foods: 'id', entries: 'id, time, *foodIds', recipes: 'id', dailyTargets: '[nutrient+validFrom]' });
  await before.table('entries').bulkAdd([lateSnack, breakfast]);
  before.close();

  const entries = await readEntriesOfDay('2026-12-03');

  const occasions = entries.map((entry) => [entry.id, entry.occasion]);
  expect(occasions).toEqual([
    ['breakfast', 'breakfast'],
    ['late', 'snacks'],
  ]);
});
