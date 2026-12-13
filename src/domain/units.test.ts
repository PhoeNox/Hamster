import { describe, expect, it } from 'vitest';
import type { Serving } from './foods';
import { amountOf, inBaseUnit, initialInput, positiveQuantity, switchUnit } from './units';

const egg: Serving = { name: '1 egg', amount: 60 };

describe('initialInput', () => {
  it('is 100 in the Base Unit', () => {
    expect(initialInput()).toEqual({ quantity: 100, unit: 'baseUnit' });
  });
});

describe('amountOf', () => {
  it('is the quantity itself in the Base Unit', () => {
    const input = inBaseUnit(150);
    expect(amountOf(input)).toBe(150);
  });

  it('is the quantity times the Serving', () => {
    const input = { quantity: 2, unit: egg };
    expect(amountOf(input)).toBe(120);
  });

  it('is undefined for a quantity that is empty or not positive', () => {
    for (const quantity of [null, 0, -1, Number.NaN]) {
      const input = { quantity, unit: egg };
      expect(amountOf(input)).toBeUndefined();
    }
  });
});

describe('positiveQuantity', () => {
  it('is the quantity itself when it is positive', () => {
    expect(positiveQuantity(0.5)).toBe(0.5);
  });

  it('is undefined for a quantity that is empty or not positive', () => {
    for (const quantity of [null, 0, -1, Number.NaN]) expect(positiveQuantity(quantity)).toBeUndefined();
  });
});

describe('switchUnit', () => {
  it('sets the quantity to 1 on switching to a Serving', () => {
    const input = inBaseUnit(100);
    expect(switchUnit(input, egg)).toEqual({ quantity: 1, unit: egg });
  });

  it('keeps the amount on switching back to the Base Unit', () => {
    const input = { quantity: 2, unit: egg };
    expect(switchUnit(input, 'baseUnit')).toEqual(inBaseUnit(120));
  });

  it('keeps an empty quantity on switching back to the Base Unit', () => {
    const input = { quantity: null, unit: egg };
    expect(switchUnit(input, 'baseUnit')).toEqual({ quantity: null, unit: 'baseUnit' });
  });
});
