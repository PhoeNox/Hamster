import type { NutrientKey } from './nutrients';

// A target with neither min nor max ends the previous target from validFrom on.
export type DailyTarget = { nutrient: NutrientKey; min?: number; max?: number; validFrom: string };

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

export type TargetStatus = 'below' | 'within' | 'above';

export function targetStatus(total: number, target: DailyTarget): TargetStatus {
  if (target.min !== undefined && total < target.min) return 'below';
  if (target.max !== undefined && total > target.max) return 'above';
  return 'within';
}
