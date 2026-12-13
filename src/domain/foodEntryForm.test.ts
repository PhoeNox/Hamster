import { describe, expect, it } from 'vitest';
import type { FoodEntry } from './diary';
import { foodEntryFromForm } from './foodEntryForm';

const slice = { name: 'Slice', amount: 40 };

function bread(): FoodEntry {
  return {
    id: 'entry',
    kind: 'food',
    time: '2026-12-13T08:00',
    occasion: 'breakfast',
    portion: { foodId: 'bread', name: 'Bread', baseUnit: 'g', amount: 80, per100: { energy: 250 } },
  };
}

describe('foodEntryFromForm', () => {
  it('takes amount, time and Occasion, converting a Serving to the Base Unit', () => {
    const form = { input: { quantity: 3, unit: slice }, time: '2026-12-13T16:00', occasion: 'snacks' as const };

    const edited = foodEntryFromForm(bread(), form);

    expect(edited).toEqual({ ...bread(), time: '2026-12-13T16:00', occasion: 'snacks', portion: { ...bread().portion, amount: 120 } });
  });

  it('has no Food Entry without a valid amount', () => {
    const form = { input: { quantity: null, unit: 'baseUnit' as const }, time: '2026-12-13T08:00', occasion: 'breakfast' as const };

    expect(foodEntryFromForm(bread(), form)).toBeUndefined();
  });
});
