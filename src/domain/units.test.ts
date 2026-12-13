import { describe, expect, it } from 'vitest';
import type { Serving } from './foods';
import { amountOf, inBaseUnit, switchUnit } from './units';

const egg: Serving = { name: '1 egg', amount: 60 };
const box: Serving = { name: '1 box', amount: 600 };

describe('amountOf', () => {
  it('is the quantity itself in the Base Unit', () => {
    const input = inBaseUnit(150);
    expect(amountOf(input)).toBe(150);
  });

  it('is the quantity times the Serving', () => {
    const input = { quantity: 2, unit: egg };
    expect(amountOf(input)).toBe(120);
  });
});

describe('switchUnit', () => {
  it('sets the quantity to 1 on switching to a Serving', () => {
    const input = inBaseUnit(100);
    expect(switchUnit(input, egg)).toEqual({ quantity: 1, unit: egg });
  });

  it('sets the quantity to 1 on switching from one Serving to another', () => {
    const input = { quantity: 3, unit: egg };
    expect(switchUnit(input, box)).toEqual({ quantity: 1, unit: box });
  });

  it('keeps the amount on switching back to the Base Unit', () => {
    const input = { quantity: 2, unit: egg };
    expect(switchUnit(input, 'baseUnit')).toEqual(inBaseUnit(120));
  });
});
