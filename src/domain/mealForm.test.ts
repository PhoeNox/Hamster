import { describe, expect, it } from 'vitest';
import type { Meal, Portion } from './diary';
import { mealFromForm } from './mealForm';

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

describe('mealFromForm', () => {
  it('gives back the Meal unchanged when nothing was edited', () => {
    const meal = breakfast();
    const { portions } = meal;

    expect(mealFromForm(meal, { name: meal.name, time: meal.time, occasion: meal.occasion, portions })).toEqual(meal);
  });

  it('trims the name and takes time, Occasion and Portions', () => {
    const portions = [portion('bread', 120)];

    const edited = mealFromForm(breakfast(), { name: ' Brunch ', time: '2026-12-13T11:30', occasion: 'lunch', portions });

    expect(edited).toEqual({ ...breakfast(), name: 'Brunch', time: '2026-12-13T11:30', occasion: 'lunch', portions });
  });

  it('has no Meal while a Portion has no valid amount', () => {
    const form = { name: 'Breakfast', time: '2026-12-13T08:00', occasion: 'breakfast' as const, portions: undefined };

    expect(mealFromForm(breakfast(), form)).toBeUndefined();
  });
});
