import { describe, expect, it } from 'vitest';
import type { Food, FoodDraft } from './foods';
import { foodForm, foodFromForm, switchReference } from './foodForm';

const egg = { name: 'Egg', amount: 60 };

function eggs(): Food {
  return {
    id: 'eggs',
    name: 'Eggs',
    baseUnit: 'g',
    per100: { energy: 150, protein: 10.5 },
    servings: [egg],
    barcode: '4000000000001',
    source: 'openFoodFacts',
  };
}

describe('foodForm', () => {
  it('shows the values per 100 Base Units with the Food’s fields', () => {
    const form = foodForm(eggs());

    expect(form).toEqual({
      name: 'Eggs',
      baseUnit: 'g',
      entered: { energy: 150, protein: 10.5 },
      servings: [egg],
      reference: null,
      barcode: '4000000000001',
    });
  });

  it('shows an empty barcode for a Food without one', () => {
    const draft: FoodDraft = { ...eggs(), barcode: undefined };

    expect(foodForm(draft).barcode).toBe('');
  });
});

describe('switchReference', () => {
  it('shows the values per the chosen Serving', () => {
    const form = foodForm(eggs());

    const perEgg = switchReference(form, egg);

    expect(perEgg.reference).toBe(egg);
    expect(perEgg.entered).toEqual({ energy: 90, protein: 6.3 });
  });

  it('shows the values per 100 Base Units again', () => {
    const perEgg = { ...foodForm(eggs()), entered: { energy: 90, protein: 6.3 }, reference: egg };

    const per100 = switchReference(perEgg, null);

    expect(per100.reference).toBeNull();
    expect(per100.entered).toEqual({ energy: 150, protein: 10.5 });
  });

  it('keeps the values when the shown Serving has no amount', () => {
    const empty = { name: 'Slice', amount: 0 };
    const form = { ...foodForm(eggs()), servings: [empty], reference: empty };

    const per100 = switchReference(form, null);

    expect(per100.entered).toEqual({ energy: 150, protein: 10.5 });
  });

  it('leaves the other fields alone', () => {
    const form = foodForm(eggs());

    const { name, baseUnit, servings, barcode } = switchReference(form, egg);

    expect({ name, baseUnit, servings, barcode }).toEqual({ name: 'Eggs', baseUnit: 'g', servings: [egg], barcode: '4000000000001' });
  });
});

describe('foodFromForm', () => {
  it('stores the values per 100 Base Units when they are shown per a Serving', () => {
    const form = { ...foodForm(eggs()), entered: { energy: 90, protein: 6.3 }, reference: egg };

    expect(foodFromForm(eggs(), form).per100).toEqual({ energy: 150, protein: 10.5 });
  });

  it('drops empty values', () => {
    const form = { ...foodForm(eggs()), entered: { energy: 150, protein: null, fat: 0 } };

    expect(foodFromForm(eggs(), form).per100).toEqual({ energy: 150, fat: 0 });
  });

  it('trims the name and drops a blank barcode', () => {
    const form = { ...foodForm(eggs()), name: '  Free-range eggs ', barcode: '  ' };

    const edited = foodFromForm(eggs(), form);

    expect(edited.name).toBe('Free-range eggs');
    expect(edited.barcode).toBeUndefined();
  });

  it('trims the barcode', () => {
    const form = { ...foodForm(eggs()), barcode: ' 4000000000002 ' };

    expect(foodFromForm(eggs(), form).barcode).toBe('4000000000002');
  });

  it('keeps the id and source of the edited Food', () => {
    const form = { ...foodForm(eggs()), baseUnit: 'ml' as const, servings: [] };

    const edited = foodFromForm(eggs(), form);

    expect(edited).toMatchObject({ id: 'eggs', source: 'openFoodFacts', baseUnit: 'ml', servings: [] });
  });
});
