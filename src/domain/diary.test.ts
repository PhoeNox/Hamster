import { describe, expect, it } from 'vitest';
import type { Food, NutrientValues } from './foods';
import { addDays, backfill, byOccasion, clockTimeOf, dayOf, dayTotals, editFoodEntry, energyOf, foodIdsOf, logFood, occasionAt, relativeDay, timeOf, timeOnDay, type Entry, type FoodEntry, type Portion } from './diary';

describe('addDays', () => {
  it('pages across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('relativeDay', () => {
  it('names the days next to today and no others', () => {
    expect(relativeDay('2026-12-31', '2027-01-01')).toBe('yesterday');
    expect(relativeDay('2027-01-01', '2027-01-01')).toBe('today');
    expect(relativeDay('2027-01-02', '2027-01-01')).toBe('tomorrow');
    expect(relativeDay('2026-12-30', '2027-01-01')).toBeUndefined();
    expect(relativeDay('2027-01-03', '2027-01-01')).toBeUndefined();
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

describe('timeOnDay', () => {
  it('is the given day at the local time to the minute', () => {
    const lateEvening = new Date(2026, 11, 3, 23, 5, 42);
    expect(timeOnDay('2026-11-18', lateEvening)).toBe('2026-11-18T23:05');
  });
});

describe('clockTimeOf', () => {
  it('is the hours and minutes of an Entry time', () => {
    const clockTime = clockTimeOf('2026-12-03T23:05');

    expect(clockTime).toBe('23:05');
  });
});

describe('occasionAt', () => {
  it.each([
    ['04:00', 'breakfast'],
    ['10:59', 'breakfast'],
    ['11:00', 'lunch'],
    ['14:59', 'lunch'],
    ['15:00', 'snacks'],
    ['16:59', 'snacks'],
    ['17:00', 'dinner'],
    ['21:59', 'dinner'],
    ['22:00', 'snacks'],
    ['03:59', 'snacks'],
  ])('puts %s into %s', (clockTime, occasion) => {
    expect(occasionAt(`2026-12-03T${clockTime}`)).toBe(occasion);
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

    const entry = logFood(food, 80, '2026-12-03T08:15', 'lunch');
    food.name = 'Rye Bread';
    food.per100.energy = 220;

    expect(entry).toEqual({
      kind: 'food',
      time: '2026-12-03T08:15',
      occasion: 'lunch',
      portion: { foodId: 'bread', name: 'Bread', baseUnit: 'g', amount: 80, per100: { energy: 250 } },
    });
  });
});

describe('editFoodEntry', () => {
  it('changes the amount, time and Occasion and keeps the frozen Portion', () => {
    const entry = logEntry(80, { energy: 250 });

    const edited = editFoodEntry(entry, 120, '2026-12-03T19:30', 'dinner');

    expect(edited).toEqual({
      id: 'entry',
      kind: 'food',
      time: '2026-12-03T19:30',
      occasion: 'dinner',
      portion: { ...entry.portion, amount: 120 },
    });
  });
});

describe('dayTotals', () => {
  it('sums the Tracked Nutrients of all Portions scaled to their amounts', () => {
    const entries = [logEntry(200, { energy: 50, protein: 3 }), logEntry(50, { energy: 400, fat: 10 })];

    const totals = dayTotals(entries, ['energy', 'protein']);

    expect(totals).toEqual([
      { nutrient: 'energy', state: 'complete', value: 300 },
      { nutrient: 'protein', state: 'incomplete', value: 6, missing: 1 },
    ]);
  });

  it('adds every Portion of a Meal and counts a Meal lacking a value as one Entry', () => {
    const meal = logMeal([portion(200, { energy: 100 }), portion(10, { protein: 20 }), portion(10, {})]);
    const entries = [logEntry(100, { energy: 50 }), meal, logEntry(10, {})];

    const totals = dayTotals(entries, ['energy']);

    expect(totals).toEqual([{ nutrient: 'energy', state: 'incomplete', value: 250, missing: 2 }]);
  });

  it('takes the entered Nutrients of a Meal as they are and counts a missing one', () => {
    const entries = [logEntry(200, { energy: 50, protein: 3 }), logEnteredMeal({ energy: 650 })];

    const totals = dayTotals(entries, ['energy', 'protein']);

    expect(totals).toEqual([
      { nutrient: 'energy', state: 'complete', value: 750 },
      { nutrient: 'protein', state: 'incomplete', value: 6, missing: 1 },
    ]);
  });
});

describe('energyOf', () => {
  it('sums the energy over every Portion of every Entry', () => {
    const known = portion(50, { energy: 101 });
    const unknown = portion(10, {});
    const meal = logMeal([known, unknown]);
    const entry = logEntry(50, { energy: 101 });

    expect(energyOf([meal, entry])).toEqual({ nutrient: 'energy', state: 'incomplete', value: 101, missing: 1 });
  });

  it('stays unknown when a Meal without Portions joins an Entry without a value', () => {
    const emptyMeal = logMeal([]);
    const entry = logEntry(50, {});

    expect(energyOf([emptyMeal, entry])).toEqual({ nutrient: 'energy', state: 'unknown' });
  });

  it('counts a Meal with entered Nutrients, also one without an energy value', () => {
    const entered = logEnteredMeal({ energy: 650 });
    const withoutEnergy = logEnteredMeal({ protein: 20 });

    expect(energyOf([entered])).toEqual({ nutrient: 'energy', state: 'complete', value: 650 });
    expect(energyOf([entered, withoutEnergy])).toEqual({ nutrient: 'energy', state: 'incomplete', value: 650, missing: 1 });
  });
});

describe('byOccasion', () => {
  it('groups the Entries into every Occasion in the order of the day, keeping their order', () => {
    const lateSnack = { ...logEntry(10, {}), id: 'late', occasion: 'snacks' as const };
    const breakfast = { ...logEntry(10, {}), id: 'breakfast', occasion: 'breakfast' as const };
    const earlySnack = { ...logEntry(10, {}), id: 'early', occasion: 'snacks' as const };

    const groups = byOccasion([earlySnack, breakfast, lateSnack]);

    expect(groups).toEqual([
      { occasion: 'breakfast', entries: [breakfast] },
      { occasion: 'lunch', entries: [] },
      { occasion: 'dinner', entries: [] },
      { occasion: 'snacks', entries: [earlySnack, lateSnack] },
    ]);
  });
});

describe('backfill', () => {
  it('fills values missing from the Portion and keeps the known ones', () => {
    const entry = logEntry(80, { energy: 250 });
    const corrected: Food = {
      id: 'food',
      name: 'Rye Bread',
      baseUnit: 'g',
      per100: { energy: 220, protein: 8 },
      servings: [],
      source: 'custom',
    };

    const filled = backfill(entry, corrected);

    expect(filled).toEqual({ ...entry, portion: { ...entry.portion, per100: { energy: 250, protein: 8 } } });
  });

  it('leaves Portions of other Foods untouched', () => {
    const entry = logEntry(80, { energy: 250 });
    const other: Food = {
      id: 'other',
      name: 'Other',
      baseUnit: 'g',
      per100: { protein: 8 },
      servings: [],
      source: 'custom',
    };

    const filled = backfill(entry, other);

    expect(filled).toEqual(entry);
  });

  it('fills only the Meal Portions of that Food', () => {
    const meal = logMeal([portion(100, { energy: 250 }), portion(50, {}, 'other')]);
    const corrected: Food = { id: 'food', name: 'Food', baseUnit: 'g', per100: { protein: 8 }, servings: [], source: 'custom' };

    const filled = backfill(meal, corrected);

    expect(filled).toEqual({ ...meal, portions: [portion(100, { energy: 250, protein: 8 }), portion(50, {}, 'other')] });
  });

  it('leaves a Meal with entered Nutrients unchanged', () => {
    const meal = logEnteredMeal({ energy: 650 });
    const food: Food = { id: 'food', name: 'Food', baseUnit: 'g', per100: { protein: 8 }, servings: [], source: 'custom' };

    const filled = backfill(meal, food);

    expect(filled).toEqual(meal);
  });
});

describe('foodIdsOf', () => {
  it('lists the Food of every Meal Portion', () => {
    const meal = logMeal([portion(100, {}, 'flour'), portion(50, {}, 'water')]);

    expect(foodIdsOf(meal)).toEqual(['flour', 'water']);
  });
});

function portion(amount: number, per100: NutrientValues, foodId = 'food'): Portion {
  return { foodId, name: 'Food', baseUnit: 'g', amount, per100 };
}

function logEntry(amount: number, per100: NutrientValues): FoodEntry {
  const foodPortion = portion(amount, per100);
  return { id: 'entry', kind: 'food', time: '2026-12-03T12:00', occasion: 'lunch', portion: foodPortion };
}

function logMeal(portions: Portion[]): Entry {
  return { id: 'meal', kind: 'meal', time: '2026-12-03T12:00', occasion: 'lunch', name: 'Meal', servings: 1, portions };
}

function logEnteredMeal(nutrients: NutrientValues): Entry {
  return { id: 'entered', kind: 'meal', time: '2026-12-03T12:00', occasion: 'lunch', name: 'Canteen', servings: 1, nutrients };
}
