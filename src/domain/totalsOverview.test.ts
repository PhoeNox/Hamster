import { describe, expect, it } from 'vitest';
import type { NutrientKey, Totals } from './nutrients';
import type { Bound, DailyTarget, TargetsByNutrient } from './targets';
import { totalsOverview } from './totalsOverview';

const validFrom = '2026-11-01';

function totalsOf(values: Partial<Record<NutrientKey, number>>): Totals {
  return Object.entries(values).map(([nutrient, value]) => ({ nutrient: nutrient as NutrientKey, state: 'complete', value }));
}

describe('totalsOverview', () => {
  it('hides a Nutrient without target by default', () => {
    const totals = totalsOf({ protein: 70, fat: 50 });
    const targets: TargetsByNutrient = { protein: { nutrient: 'protein', min: 90, validFrom } };
    const overview = totalsOverview(totals, targets);
    expect(overview.rows.map((row) => [row.nutrient, row.shownByDefault])).toEqual([
      ['protein', true],
      ['fat', false],
    ]);
  });

  it('shows every Nutrient with a target among five Tracked Nutrients, energy as the hero', () => {
    const totals = totalsOf({ energy: 1700, protein: 100, fat: 40, carbohydrates: 200, fibre: 35 });
    const targets = targetsFor({ energy: { max: 2200 }, protein: { min: 90 }, fat: { max: 50 }, carbohydrates: { max: 250 }, fibre: { min: 30 } });
    const overview = totalsOverview(totals, targets);
    expect(overview.hero?.nutrient).toBe('energy');
    expect(overview.rows.map((row) => [row.nutrient, row.shownByDefault])).toEqual([
      ['protein', true],
      ['fat', true],
      ['carbohydrates', true],
      ['fibre', true],
    ]);
    expect(overview.hiddenCount).toBe(0);
  });

  it('shows only Macronutrients with a target and Nutrients outside their target among more than five', () => {
    const totals = totalsOf({ energy: 1700, protein: 100, fat: 40, carbohydrates: 200, fibre: 35, calcium: 600, iron: 20, vitaminC: 50 });
    const targets = targetsFor({ protein: { min: 90 }, fibre: { min: 30 }, calcium: { min: 1000 }, iron: { max: 15 } });
    const overview = totalsOverview(totals, targets);
    expect(overview.hero?.nutrient).toBe('energy');
    expect(overview.rows.map((row) => [row.nutrient, row.shownByDefault])).toEqual([
      ['protein', true],
      ['fat', false],
      ['carbohydrates', false],
      ['fibre', false],
      ['calcium', true],
      ['iron', true],
      ['vitaminC', false],
    ]);
    expect(overview.hiddenCount).toBe(4);
  });

  it('has no hero when energy is not tracked', () => {
    const totals = totalsOf({ protein: 70 });
    const overview = totalsOverview(totals, {});
    expect(overview.hero).toBeUndefined();
    expect(overview.rows.map((row) => row.nutrient)).toEqual(['protein']);
  });

  it('has no status and an empty bar for a Nutrient no Entry knows', () => {
    const totals: Totals = [{ nutrient: 'protein', state: 'unknown' }];
    const targets = targetsFor({ protein: { min: 90 } });
    const [row] = totalsOverview(totals, targets).rows;
    expect([row.status, row.fill, row.shownByDefault]).toEqual([undefined, 0, true]);
  });

  describe('bar geometry, on a scale ending at 118 % of the largest of total, minimum and maximum', () => {
    function geometryOf(total: number, bounds?: Pick<DailyTarget, Bound>) {
      const totals = totalsOf({ protein: total });
      const targets = bounds ? targetsFor({ protein: bounds }) : {};
      const bar = totalsOverview(totals, targets).rows[0];
      const rounded = (fraction: number | undefined) => fraction && Math.round(fraction * 1000) / 1000;
      return {
        fill: rounded(bar.fill),
        band: bar.band && { from: rounded(bar.band.from), to: rounded(bar.band.to) },
        minMark: rounded(bar.minMark),
        maxMark: rounded(bar.maxMark),
      };
    }

    it('bands from the minimum to the maximum, both marked', () => {
      expect(geometryOf(59, { min: 29.5, max: 100 })).toEqual({ fill: 0.5, band: { from: 0.25, to: 0.847 }, minMark: 0.25, maxMark: 0.847 });
    });

    it('bands from the minimum to the end of the scale for a minimum only', () => {
      expect(geometryOf(50, { min: 100 })).toEqual({ fill: 0.424, band: { from: 0.847, to: 1 }, minMark: 0.847, maxMark: undefined });
    });

    it('bands from zero to the maximum for a maximum only, the fill reaching beyond it', () => {
      expect(geometryOf(59, { max: 50 })).toEqual({ fill: 0.847, band: { from: 0, to: 0.718 }, minMark: undefined, maxMark: 0.718 });
    });

    it('has neither band nor marks without a target', () => {
      expect(geometryOf(59)).toEqual({ fill: 0.847, band: undefined, minMark: undefined, maxMark: undefined });
      expect(geometryOf(0).fill).toBe(0);
    });
  });
});

function targetsFor(bounds: Partial<Record<NutrientKey, Pick<DailyTarget, Bound>>>): TargetsByNutrient {
  const entries = Object.entries(bounds).map(([nutrient, bound]) => [nutrient, { nutrient, ...bound, validFrom }]);
  return Object.fromEntries(entries);
}
