import type { NutrientKey } from './nutrients';

export type DailyTarget = { nutrient: NutrientKey; min?: number; max?: number; validFrom: string };

export type Bound = 'min' | 'max';

export type TargetsByNutrient = Partial<Record<NutrientKey, DailyTarget>>;

export function targetsOn(day: string, targets: DailyTarget[]): TargetsByNutrient {
  const latest: TargetsByNutrient = {};
  for (const target of targets) {
    const current = latest[target.nutrient];
    const isValid = target.validFrom <= day;
    const isNewer = current === undefined || target.validFrom > current.validFrom;
    if (isValid && isNewer) latest[target.nutrient] = target;
  }
  const active = Object.values(latest).filter((target) => target.min !== undefined || target.max !== undefined);
  const entries = active.map((target) => [target.nutrient, target]);
  return Object.fromEntries(entries);
}

export function changeDailyTarget(
  current: DailyTarget | undefined,
  nutrient: NutrientKey,
  bound: Bound,
  value: number | undefined,
  day: string,
): DailyTarget {
  const changed: DailyTarget = { nutrient, min: current?.min, max: current?.max, validFrom: day };
  changed[bound] = value;
  return changed;
}

// A Daily Target with neither min nor max ends the previous one from validFrom on.
export function endDailyTarget(nutrient: NutrientKey, day: string): DailyTarget {
  return { nutrient, validFrom: day };
}

export type TargetStatus = 'below' | 'within' | 'above';

export function targetStatus(total: number, target: DailyTarget): TargetStatus {
  if (target.min !== undefined && total < target.min) return 'below';
  if (target.max !== undefined && total > target.max) return 'above';
  return 'within';
}
