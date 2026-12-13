import type { Meal, MealDraft, Occasion, Portion } from './diary';

/** The Meal editor's fields; `portions` is `undefined` while a Portion has no valid amount. */
export type MealForm = { name: string; time: string; occasion: Occasion; portions: Portion[] | undefined };

/** The edited Meal, or `undefined` while a Portion has no valid amount. */
export function mealFromForm<T extends Meal | MealDraft>(meal: T, form: MealForm): T | undefined {
  const { name, time, occasion, portions } = form;
  if (!portions) return undefined;
  return { ...meal, name: name.trim(), time, occasion, portions };
}
