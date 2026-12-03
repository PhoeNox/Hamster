import { describe, expect, it } from 'vitest';
import { scale, sum } from './nutrients';

describe('scale', () => {
  it('turns values per 100 into values for the amount, keeping unknown values absent', () => {
    const per100 = { energy: 250, protein: 8, fat: 0 };

    expect(scale(per100, 30)).toEqual({ energy: 75, protein: 2.4, fat: 0 });
  });
});

describe('sum', () => {
  it('adds the known values per key and counts the values lacking', () => {
    const values = [{ energy: 100, protein: 5 }, { energy: 50 }, {}];

    const { total, missing } = sum(values, ['energy', 'protein', 'fat']);

    expect(total).toEqual({ energy: 150, protein: 5, fat: 0 });
    expect(missing).toEqual({ energy: 1, protein: 2, fat: 3 });
  });
});
