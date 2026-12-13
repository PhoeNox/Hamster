import type { Meal, MealDraft, Occasion, Portion } from './diary';
import { amountOf, inBaseUnit, type AmountInput } from './units';

export type PortionRow = { portion: Portion; input: AmountInput };

/** The Meal editor's fields. */
export type MealForm = { name: string; time: string; occasion: Occasion; rows: PortionRow[] };

export function portionRow(portion: Portion): PortionRow {
  const input = inBaseUnit(portion.amount);
  return { portion, input };
}

function portionOfRow(row: PortionRow): Portion | undefined {
  const amount = amountOf(row.input);
  if (amount === undefined) return undefined;
  return { ...row.portion, amount };
}

/** The edited Meal, or `undefined` while a row has no valid amount. */
export function mealFromForm<T extends Meal | MealDraft>(meal: T, form: MealForm): T | undefined {
  const portions = form.rows.map(portionOfRow);
  if (!portions.every((portion): portion is Portion => portion !== undefined)) return undefined;
  const { name, time, occasion } = form;
  return { ...meal, name: name.trim(), time, occasion, portions };
}
