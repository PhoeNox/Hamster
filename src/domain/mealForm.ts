import type { Meal, MealDraft, Occasion, Portion } from './diary';
import { knownValues, type EnteredValues } from './foods';

/** What a Meal holds: directly entered Nutrients, or Portions of Foods. */
export type MealKind = 'nutrients' | 'foods';

/**
 * The Meal editor's fields, with the input of both kinds; `kind` is the one shown.
 * `portions` is `undefined` while a Portion has no valid amount.
 */
export type MealForm = {
  name: string;
  time: string;
  occasion: Occasion;
  kind: MealKind;
  entered: EnteredValues;
  portions: Portion[] | undefined;
};

export function mealKindOf(meal: MealDraft): MealKind {
  return meal.nutrients ? 'nutrients' : 'foods';
}

/** The edited Meal, holding only the kind shown, or `undefined` while a shown Portion has no valid amount. */
export function mealFromForm(meal: Meal | MealDraft, form: MealForm): Meal | MealDraft | undefined {
  const { time, occasion } = form;
  const name = form.name.trim();
  if (form.kind === 'nutrients') {
    const { portions, recipeId, ...kept } = meal;
    const nutrients = knownValues(form.entered);
    return { ...kept, name, time, occasion, nutrients };
  }
  if (!form.portions) return undefined;
  const { nutrients, ...kept } = meal;
  return { ...kept, name, time, occasion, portions: form.portions };
}
