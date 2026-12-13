import { describe, expect, it } from 'vitest';
import type { Meal, Portion } from './diary';
import { mealFromForm, portionRow } from './mealForm';

const slice = { name: 'Slice', amount: 40 };

function portion(foodId: string, amount: number): Portion {
  return { foodId, name: foodId, baseUnit: 'g', amount, per100: { energy: 250 } };
}

function breakfast(): Meal {
  return {
    id: 'breakfast',
    kind: 'meal',
    time: '2026-12-13T08:00',
    occasion: 'breakfast',
    name: 'Breakfast',
    portions: [portion('bread', 80), portion('butter', 10)],
  };
}

describe('portionRow', () => {
  it('opens a Portion in the Base Unit', () => {
    expect(portionRow(portion('bread', 80)).input).toEqual({ quantity: 80, unit: 'baseUnit' });
  });
});

describe('mealFromForm', () => {
  it('gives back the Meal unchanged when nothing was edited', () => {
    const meal = breakfast();
    const rows = meal.portions.map(portionRow);

    expect(mealFromForm(meal, { name: meal.name, time: meal.time, occasion: meal.occasion, rows })).toEqual(meal);
  });

  it('trims the name and takes time and Occasion', () => {
    const rows = breakfast().portions.map(portionRow);

    const edited = mealFromForm(breakfast(), { name: ' Brunch ', time: '2026-12-13T11:30', occasion: 'lunch', rows });

    expect(edited).toMatchObject({ id: 'breakfast', name: 'Brunch', time: '2026-12-13T11:30', occasion: 'lunch' });
  });

  it('takes each row’s amount, converting a Serving to the Base Unit', () => {
    const [breadRow, butterRow] = breakfast().portions.map(portionRow);
    const rows = [{ ...breadRow, input: { quantity: 3, unit: slice } }, butterRow];

    const edited = mealFromForm(breakfast(), { name: 'Breakfast', time: '2026-12-13T08:00', occasion: 'breakfast', rows });

    expect(edited?.portions).toEqual([portion('bread', 120), portion('butter', 10)]);
  });

  it('has no Meal while a row has no valid amount', () => {
    const [breadRow, butterRow] = breakfast().portions.map(portionRow);
    const rows = [breadRow, { ...butterRow, input: { quantity: 0, unit: 'baseUnit' as const } }];

    expect(mealFromForm(breakfast(), { name: 'Breakfast', time: '2026-12-13T08:00', occasion: 'breakfast', rows })).toBeUndefined();
  });
});
