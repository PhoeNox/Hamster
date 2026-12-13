import { macronutrients, type NutrientTotal, type Totals } from './nutrients';
import { targetStatus, type DailyTarget, type TargetsByNutrient, type TargetStatus } from './targets';

export type NutrientBar = NutrientTotal & {
  target?: DailyTarget;
  status?: TargetStatus;
  shownByDefault: boolean;
  fill: number;
  band?: { from: number; to: number };
  minMark?: number;
  maxMark?: number;
};

export type TotalsOverview = { hero?: NutrientBar; rows: NutrientBar[]; hiddenCount: number };

const manyTrackedNutrients = 5;
const scaleHeadroom = 1.18;

function geometry(total: number, target: DailyTarget | undefined) {
  const scale = Math.max(total, target?.min ?? 0, target?.max ?? 0) * scaleHeadroom || 1;
  const fraction = (value: number | undefined) => value === undefined ? undefined : value / scale;
  const band = target && { from: (target.min ?? 0) / scale, to: (target.max ?? scale) / scale };
  return { fill: total / scale, band, minMark: fraction(target?.min), maxMark: fraction(target?.max) };
}

export function totalsOverview(totals: Totals, targets: TargetsByNutrient): TotalsOverview {
  const isMany = totals.length > manyTrackedNutrients;
  const bars = totals.map((total): NutrientBar => {
    const target = targets[total.nutrient];
    const value = total.state === 'unknown' ? 0 : total.value;
    const status = total.state === 'unknown' ? undefined : target && targetStatus(value, target);
    const shownByDefault = target !== undefined && (!isMany || macronutrients.includes(total.nutrient) || status !== 'within');
    return { ...total, target, status, shownByDefault, ...geometry(value, target) };
  });
  const hero = bars.find((bar) => bar.nutrient === 'energy');
  const rows = bars.filter((bar) => bar !== hero);
  const hiddenCount = rows.filter((row) => !row.shownByDefault).length;
  return { hero, rows, hiddenCount };
}
