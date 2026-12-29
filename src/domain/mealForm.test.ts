import { describe, expect, it } from 'vitest';
import type { Meal, Portion } from './diary';
import { losesAllInput, mealContentOf, mealFromForm, scaleNutrients, switchContent, type MealForm, type MealContentInput } from './mealForm';
import type { NutrientKey } from './nutrients';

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
    servings: 1,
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
    servings: 1,
    nutrients: { energy: 650, calcium: 120 },
  };
}

function formOf(meal: Meal): MealForm {
  const { name, time, occasion, servings } = meal;
  return { name, time, occasion, servings, content: mealContentOf(meal), entered: { ...meal.nutrients }, portions: meal.portions ?? [] };
}

describe('mealFromForm', () => {
  it.each([breakfast(), canteenLunch()])('gives back the Meal unchanged when nothing was edited: $name', (meal) => {
    const form = formOf(meal);

    expect(mealFromForm(meal, form)).toEqual(meal);
  });

  it('trims the name and takes time, Occasion, Servings and Portions', () => {
    const portions = [portion('bread', 120)];
    const form: MealForm = { ...formOf(breakfast()), name: ' Brunch ', time: '2026-12-13T11:30', occasion: 'lunch', servings: 1.5, portions };

    const edited = mealFromForm(breakfast(), form);

    expect(edited).toEqual({ ...breakfast(), name: 'Brunch', time: '2026-12-13T11:30', occasion: 'lunch', servings: 1.5, portions });
  });

  it('takes the entered Nutrients, an emptied field as unknown rather than 0', () => {
    const form: MealForm = { ...formOf(canteenLunch()), entered: { energy: null, protein: 0, calcium: 120 } };

    const edited = mealFromForm(canteenLunch(), form);

    expect(edited).toEqual({ ...canteenLunch(), nutrients: { protein: 0, calcium: 120 } });
  });

  it('keeps only the Nutrients when shown, even while a hidden Portion has no valid amount', () => {
    const form: MealForm = { ...formOf(breakfast()), content: 'nutrients', entered: { energy: 400 }, portions: undefined };

    const edited = mealFromForm(breakfast(), form);

    const { portions: _, recipeId: __, ...common } = breakfast();
    expect(edited).toStrictEqual({ ...common, nutrients: { energy: 400 } });
  });

  it('keeps only the Portions when the Foods are shown', () => {
    const portions = [portion('bread', 80)];
    const form: MealForm = { ...formOf(canteenLunch()), content: 'foods', portions };

    const edited = mealFromForm(canteenLunch(), form);

    const { nutrients: _, ...common } = canteenLunch();
    expect(edited).toStrictEqual({ ...common, portions });
  });

  it('has no Meal while a shown Portion has no valid amount', () => {
    const form: MealForm = { ...formOf(breakfast()), portions: undefined };

    expect(mealFromForm(breakfast(), form)).toBeUndefined();
  });

  it('has no Meal while the Servings are not a positive number', () => {
    const form: MealForm = { ...formOf(canteenLunch()), servings: undefined };

    expect(mealFromForm(canteenLunch(), form)).toBeUndefined();
  });
});

describe('scaleNutrients', () => {
  it('scales entered and prefilled values alike to the new Servings, rounded, an emptied field staying empty', () => {
    const input = { entered: { energy: 300.6, protein: 7.43, fat: null }, prefilled: { energy: 300.6, protein: 7.43 } };

    const scaled = scaleNutrients(input, 1, 3);

    expect(scaled).toEqual({ entered: { energy: 901.8, protein: 22.29, fat: null }, prefilled: { energy: 901.8, protein: 22.29 } });
  });
});

describe('losesAllInput', () => {
  const bread = portion('bread', 80);

  it.each([
    { name: 'no Foods shown, Nutrients hidden', content: 'foods', entered: { energy: 650 }, portions: [], loses: true },
    { name: 'no Nutrients shown, Foods hidden', content: 'nutrients', entered: { energy: null }, portions: [bread], loses: true },
    { name: 'no Nutrients shown, a Food without a valid amount hidden', content: 'nutrients', entered: {}, portions: undefined, loses: true },
    { name: 'only an untracked Nutrient behind the empty fields, Foods hidden', content: 'nutrients', entered: { iron: 5 }, portions: [bread], loses: true },
    { name: 'no Foods shown, only an untracked Nutrient hidden', content: 'foods', entered: { iron: 5 }, portions: [], loses: true },
    { name: 'both empty', content: 'foods', entered: { energy: null }, portions: [], loses: false },
    { name: 'Foods shown, Nutrients hidden', content: 'foods', entered: { energy: 650 }, portions: [bread], loses: false },
    { name: 'Nutrients shown, 0 included, Foods hidden', content: 'nutrients', entered: { energy: 0 }, portions: [bread], loses: false },
  ] as const)('is $loses with $name', ({ content, entered, portions, loses }) => {
    const form: MealForm = { ...formOf(breakfast()), content, entered, portions: portions && [...portions] };

    expect(losesAllInput(form, ['energy'])).toBe(loses);
  });
});

describe('switchContent', () => {
  const tracked: NutrientKey[] = ['energy', 'protein', 'calcium'];
  const oats: Portion = { foodId: 'oats', name: 'Oats', baseUnit: 'g', amount: 55, per100: { energy: 372, protein: 13.5 } };
  const milk: Portion = { foodId: 'milk', name: 'Milk', baseUnit: 'ml', amount: 150, per100: { energy: 64 } };
  const ofFoods: MealContentInput = { content: 'foods', entered: {}, prefilled: {}, portions: [oats, milk] };

  it('fills the Nutrients with the rounded known subtotals of the Portions, one unknown in every Food left out', () => {
    const switched = switchContent(ofFoods, 'nutrients', tracked);

    expect(switched).toMatchObject({ content: 'nutrients', entered: { energy: 300.6, protein: 7.43 } });
    expect(switched.entered).not.toHaveProperty('calcium');
  });

  it('fills fields that were emptied', () => {
    const emptied: MealContentInput = { ...ofFoods, entered: { energy: null } };

    expect(switchContent(emptied, 'nutrients', tracked).entered).toEqual({ energy: 300.6, protein: 7.43 });
  });

  it('never overwrites or completes entered values, 0 included', () => {
    const withValue: MealContentInput = { ...ofFoods, entered: { protein: 0 } };

    expect(switchContent(withValue, 'nutrients', tracked).entered).toEqual({ protein: 0 });
  });

  it('fills visible fields despite a value of an untracked Nutrient, which it keeps on both switches', () => {
    const withUntracked: MealContentInput = { ...ofFoods, entered: { iron: 5, energy: null } };

    const filled = { ...withUntracked, ...switchContent(withUntracked, 'nutrients', tracked) };
    expect(filled.entered).toEqual({ iron: 5, energy: 300.6, protein: 7.43 });

    expect(switchContent(filled, 'foods', tracked).entered).toEqual({ iron: 5 });
  });

  it.each([
    { name: 'without any Portion', portions: [] },
    { name: 'while a Portion has no valid amount', portions: undefined },
  ])('fills in nothing $name', ({ portions }) => {
    expect(switchContent({ ...ofFoods, portions }, 'nutrients', tracked).entered).toEqual({});
  });

  it('empties an unchanged prefill on switching back, so that the next switch takes the Foods as they are then', () => {
    const filled = { ...ofFoods, ...switchContent(ofFoods, 'nutrients', tracked) };

    const back = { ...filled, ...switchContent(filled, 'foods', tracked) };
    expect(back).toEqual(ofFoods);

    const again = switchContent({ ...back, portions: [milk] }, 'nutrients', tracked);
    expect(again.entered).toEqual({ energy: 96 });
  });

  it.each([
    { name: 'a changed value', change: { energy: 400 }, kept: { energy: 400, protein: 7.43 } },
    { name: 'an emptied field', change: { protein: null }, kept: { energy: 300.6, protein: null } },
    { name: 'an added value', change: { calcium: 120 }, kept: { energy: 300.6, protein: 7.43, calcium: 120 } },
  ])('keeps every field of a prefill with $name through later switches', ({ change, kept }) => {
    const filled = { ...ofFoods, ...switchContent(ofFoods, 'nutrients', tracked) };
    const changed: MealContentInput = { ...filled, entered: { ...filled.entered, ...change } };

    const back = { ...changed, ...switchContent(changed, 'foods', tracked) };
    expect(back.entered).toEqual(kept);

    const again = switchContent(back, 'nutrients', tracked);
    expect(again.entered).toEqual(kept);
  });

  it('keeps values that were once changed, even when they match the former prefill again', () => {
    const filled = { ...ofFoods, ...switchContent(ofFoods, 'nutrients', tracked) };
    const changed: MealContentInput = { ...filled, entered: { ...filled.entered, energy: 400 } };
    const back = { ...changed, ...switchContent(changed, 'foods', tracked) };
    const again = { ...back, ...switchContent(back, 'nutrients', tracked) };
    const restored: MealContentInput = { ...again, entered: filled.entered };

    expect(switchContent(restored, 'foods', tracked).entered).toEqual(filled.entered);
  });
});
