import { describe, expect, it } from 'vitest';
import { changeDailyTarget, endDailyTarget, targetStatus, targetsOn, type DailyTarget } from './targets';

describe('targetsOn', () => {
  const proteinSince1st: DailyTarget = { nutrient: 'protein', min: 80, validFrom: '2026-12-01' };
  const proteinSince5th: DailyTarget = { nutrient: 'protein', min: 100, max: 150, validFrom: '2026-12-05' };
  const energySince3rd: DailyTarget = { nutrient: 'energy', max: 2200, validFrom: '2026-12-03' };
  const energyRemovedOn7th: DailyTarget = { nutrient: 'energy', validFrom: '2026-12-07' };
  const targets = [proteinSince5th, energyRemovedOn7th, proteinSince1st, energySince3rd];

  it('takes the latest target per Nutrient set on or before the day', () => {
    expect(targetsOn('2026-12-04', targets)).toEqual({ protein: proteinSince1st, energy: energySince3rd });
    expect(targetsOn('2026-12-05', targets)).toEqual({ protein: proteinSince5th, energy: energySince3rd });
  });

  it('has no target before the first one was set', () => {
    expect(targetsOn('2026-11-30', targets)).toEqual({});
  });

  it('drops a target from the day it was removed', () => {
    expect(targetsOn('2026-12-07', targets)).toEqual({ protein: proteinSince5th });
  });
});

describe('changeDailyTarget', () => {
  const current: DailyTarget = { nutrient: 'protein', min: 80, max: 150, validFrom: '2026-12-01' };

  it('sets one bound from the day on and keeps the other', () => {
    const changed = changeDailyTarget(current, 'protein', 'min', 100, '2026-12-05');
    expect(changed).toEqual({ nutrient: 'protein', min: 100, max: 150, validFrom: '2026-12-05' });
  });

  it('starts a Daily Target for a Nutrient without one', () => {
    const changed = changeDailyTarget(undefined, 'fibre', 'min', 30, '2026-12-05');
    expect(changed).toEqual({ nutrient: 'fibre', min: 30, validFrom: '2026-12-05' });
  });

  it('clears a bound without a value', () => {
    const changed = changeDailyTarget(current, 'protein', 'max', undefined, '2026-12-05');
    expect(changed).toEqual({ nutrient: 'protein', min: 80, validFrom: '2026-12-05' });
  });

  it('ends the Daily Target once both bounds are cleared', () => {
    const onlyMin: DailyTarget = { nutrient: 'protein', min: 80, validFrom: '2026-12-01' };
    const changed = changeDailyTarget(onlyMin, 'protein', 'min', undefined, '2026-12-05');
    const ended = endDailyTarget('protein', '2026-12-05');
    expect(changed).toEqual(ended);
  });
});

describe('endDailyTarget', () => {
  it('drops the Daily Target from the day on and keeps it on earlier days', () => {
    const current: DailyTarget = { nutrient: 'protein', min: 80, validFrom: '2026-12-01' };
    const ended = endDailyTarget('protein', '2026-12-05');
    const targets = [current, ended];
    const dayBefore = targetsOn('2026-12-04', targets);
    const endDay = targetsOn('2026-12-05', targets);
    expect(dayBefore).toEqual({ protein: current });
    expect(endDay).toEqual({});
  });
});

describe('targetStatus', () => {
  it('judges a total against a minimum, a maximum or both, bounds included', () => {
    const range: DailyTarget = { nutrient: 'protein', min: 80, max: 120, validFrom: '2026-12-01' };
    expect(targetStatus(79, range)).toBe('below');
    expect(targetStatus(80, range)).toBe('within');
    expect(targetStatus(120, range)).toBe('within');
    expect(targetStatus(121, range)).toBe('above');

    const onlyMax: DailyTarget = { nutrient: 'energy', max: 2200, validFrom: '2026-12-01' };
    expect(targetStatus(0, onlyMax)).toBe('within');

    const onlyMin: DailyTarget = { nutrient: 'fibre', min: 30, validFrom: '2026-12-01' };
    expect(targetStatus(1000, onlyMin)).toBe('within');
  });
});
