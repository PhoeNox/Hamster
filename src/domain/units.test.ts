import { describe, expect, it } from 'vitest';
import type { Serving } from './foods';
import { amountOf, inBaseUnit } from './units';

const egg: Serving = { name: '1 egg', amount: 60 };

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
