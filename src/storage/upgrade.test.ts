import { Dexie } from 'dexie';
import { expect, it } from 'vitest';
import { readEntriesOfDay } from './db';

it('gives Entries stored before Occasions the Occasion of their clock time, and Meals stored before Servings one Serving', async () => {
  const portion = { foodId: 'bread', name: 'Bread', baseUnit: 'g', amount: 80, per100: { energy: 250 } };
  const lateSnack = { id: 'late', kind: 'food', time: '2026-12-03T23:00', portion, foodIds: ['bread'] };
  const breakfast = { id: 'breakfast', kind: 'food', time: '2026-12-03T08:00', portion, foodIds: ['bread'] };
  const canteen = { id: 'canteen', kind: 'meal', time: '2026-12-03T12:30', name: 'Canteen', nutrients: { energy: 650 }, foodIds: [] };
  const before = new Dexie('hamster');
  before.version(1).stores({ settings: '', foods: 'id', entries: 'id, time, *foodIds', recipes: 'id', dailyTargets: '[nutrient+validFrom]' });
  await before.table('entries').bulkAdd([lateSnack, breakfast, canteen]);
  before.close();

  const entries = await readEntriesOfDay('2026-12-03');

  const upgraded = entries.map((entry) => [entry.id, entry.occasion, entry.kind === 'meal' ? entry.servings : undefined]);
  expect(upgraded).toEqual([
    ['breakfast', 'breakfast', undefined],
    ['canteen', 'lunch', 1],
    ['late', 'snacks', undefined],
  ]);
});
