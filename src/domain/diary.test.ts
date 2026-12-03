import { describe, expect, it } from 'vitest';
import type { Food, NutrientValues } from './foods';
import { addDays, dayOf, dayTotals, logFood, timeOf, type Entry } from './diary';

describe('addDays', () => {
  it('pages across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('dayOf', () => {
  it('is the local calendar date', () => {
    const lateEvening = new Date(2026, 11, 3, 23, 59);
    expect(dayOf(lateEvening)).toBe('2026-12-03');
  });
});

describe('timeOf', () => {
  it('is the local date and time to the minute', () => {
    const lateEvening = new Date(2026, 11, 3, 23, 5, 42);
    expect(timeOf(lateEvening)).toBe('2026-12-03T23:05');
  });
});

describe('logFood', () => {
  it('freezes the Food into a Portion that later edits of the Food leave untouched', () => {
    const food: Food = {
      id: 'bread',
      name: 'Bread',
      baseUnit: 'g',
      per100: { energy: 250 },
      servings: [{ name: '1 slice', amount: 40 }],
      source: 'custom',
    };

    const entry = logFood(food, 80, '2026-12-03T08:15');
    food.name = 'Rye Bread';
    food.per100.energy = 220;

    expect(entry).toEqual({
      id: expect.any(String),
      kind: 'food',
      time: '2026-12-03T08:15',
      portion: { foodId: 'bread', name: 'Bread', baseUnit: 'g', amount: 80, per100: { energy: 250 } },
    });
  });
});

describe('dayTotals', () => {
  it('sums the Tracked Nutrients of all Portions scaled to their amounts', () => {
    const entries = [entry(200, { energy: 50, protein: 3 }), entry(50, { energy: 400, fat: 10 })];

    const { total, missing } = dayTotals(entries, ['energy', 'protein']);

    expect(total).toEqual({ energy: 300, protein: 6 });
    expect(missing).toEqual({ energy: 0, protein: 1 });
  });
});

function entry(amount: number, per100: NutrientValues): Entry {
  const portion = { foodId: 'food', name: 'Food', baseUnit: 'g' as const, amount, per100 };
  return { id: crypto.randomUUID(), kind: 'food', time: '2026-12-03T12:00', portion };
}
