import { describe, expect, it } from 'vitest';
import type { Meal, Portion } from './diary';
import { mealFromForm, mealKindOf, type MealForm } from './mealForm';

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
    recipeId: 'sandwich',
    portions: [portion('bread', 80), portion('butter', 10)],
  };
}

function canteenLunch(): Meal {
  return {
    id: 'lunch',
    kind: 'meal',
    time: '2026-12-13T12:00',
    occasion: 'lunch',
    name: 'Canteen',
    nutrients: { energy: 650, calcium: 120 },
  };
}

function formOf(meal: Meal): MealForm {
  const { name, time, occasion } = meal;
  return { name, time, occasion, kind: mealKindOf(meal), entered: { ...meal.nutrients }, portions: meal.portions ?? [] };
}

describe('mealFromForm', () => {
  it.each([breakfast(), canteenLunch()])('gives back the Meal unchanged when nothing was edited: $name', (meal) => {
    const form = formOf(meal);

    expect(mealFromForm(meal, form)).toEqual(meal);
  });

  it('trims the name and takes time, Occasion and Portions', () => {
    const portions = [portion('bread', 120)];
    const form: MealForm = { ...formOf(breakfast()), name: ' Brunch ', time: '2026-12-13T11:30', occasion: 'lunch', portions };

    const edited = mealFromForm(breakfast(), form);

    expect(edited).toEqual({ ...breakfast(), name: 'Brunch', time: '2026-12-13T11:30', occasion: 'lunch', portions });
  });

  it('takes the entered Nutrients, an emptied field as unknown rather than 0', () => {
    const form: MealForm = { ...formOf(canteenLunch()), entered: { energy: null, protein: 0, calcium: 120 } };

    const edited = mealFromForm(canteenLunch(), form);

    expect(edited).toEqual({ ...canteenLunch(), nutrients: { protein: 0, calcium: 120 } });
  });

  it('keeps only the Nutrients when shown, even while a hidden Portion has no valid amount', () => {
    const form: MealForm = { ...formOf(breakfast()), kind: 'nutrients', entered: { energy: 400 }, portions: undefined };

    const edited = mealFromForm(breakfast(), form);

    const { portions: _, recipeId: __, ...common } = breakfast();
    expect(edited).toStrictEqual({ ...common, nutrients: { energy: 400 } });
  });

  it('keeps only the Portions when the Foods are shown', () => {
    const portions = [portion('bread', 80)];
    const form: MealForm = { ...formOf(canteenLunch()), kind: 'foods', portions };

    const edited = mealFromForm(canteenLunch(), form);

    const { nutrients: _, ...common } = canteenLunch();
    expect(edited).toStrictEqual({ ...common, portions });
  });

  it('has no Meal while a shown Portion has no valid amount', () => {
    const form: MealForm = { ...formOf(breakfast()), portions: undefined };

    expect(mealFromForm(breakfast(), form)).toBeUndefined();
  });
});
