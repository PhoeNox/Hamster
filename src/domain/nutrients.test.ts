import { describe, expect, it } from 'vitest';
import { combine, scale, sum } from './nutrients';

describe('scale', () => {
  it('turns values per 100 into values for the amount, keeping unknown values absent', () => {
    const per100 = { energy: 250, protein: 8, fat: 0 };

    expect(scale(per100, 30)).toEqual({ energy: 75, protein: 2.4, fat: 0 });
  });
});

describe('sum', () => {
  it('is complete when every value is known, incomplete when some are, unknown when none are', () => {
    const values = [{ energy: 100, protein: 5 }, { energy: 50 }];

    const totals = sum(values, ['energy', 'protein', 'fat']);

    expect(totals).toEqual([
      { nutrient: 'energy', state: 'complete', value: 150 },
      { nutrient: 'protein', state: 'incomplete', value: 5, missing: 1 },
      { nutrient: 'fat', state: 'unknown' },
    ]);
  });

  it('is complete at zero without values', () => {
    expect(sum([], ['energy'])).toEqual([{ nutrient: 'energy', state: 'complete', value: 0 }]);
  });
});

describe('combine', () => {
  it('adds the known parts and counts every part not complete as missing', () => {
    const complete = sum([{ energy: 100, protein: 5 }], ['energy', 'protein', 'fat']);
    const incomplete = sum([{ energy: 50 }, { protein: 2 }], ['energy', 'protein', 'fat']);
    const unknown = sum([{}], ['energy', 'protein', 'fat']);

    const totals = combine([complete, incomplete, unknown], ['energy', 'protein', 'fat']);

    expect(totals).toEqual([
      { nutrient: 'energy', state: 'incomplete', value: 150, missing: 2 },
      { nutrient: 'protein', state: 'incomplete', value: 7, missing: 2 },
      { nutrient: 'fat', state: 'unknown' },
    ]);
  });
});
