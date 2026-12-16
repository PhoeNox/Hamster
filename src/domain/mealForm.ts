import { portionTotals, type Meal, type MealDraft, type Occasion, type Portion } from './diary';
import { knownValues, roundEntered, type EnteredValues, type NutrientValues } from './foods';
import type { NutrientKey } from './nutrients';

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

/** What switching the kind reads; `prefilled` holds the values the last switch filled in from the Foods. */
export type MealKindInput = Pick<MealForm, 'kind' | 'entered' | 'portions'> & { prefilled: NutrientValues };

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

/**
 * Shows the other kind. While no Tracked Nutrient has a value, they start with the totals of the Portions;
 * a prefill the user left unchanged is no input, so switching back empties it again.
 * Values of untracked Nutrients, which the editor does not show, are kept and do not count.
 */
export function switchKind(
  input: MealKindInput,
  next: MealKind,
  tracked: NutrientKey[],
): Omit<MealKindInput, 'portions'> {
  if (next === 'foods') {
    const entered = isUnchangedPrefill(input, tracked) ? withoutPrefill(input) : input.entered;
    return { kind: next, entered, prefilled: {} };
  }
  if (hasValue(input.entered, tracked)) return { kind: next, entered: input.entered, prefilled: {} };
  const prefilled = prefillFrom(input.portions ?? [], tracked);
  return { kind: next, entered: { ...input.entered, ...prefilled }, prefilled };
}

function hasValue(entered: EnteredValues, tracked: NutrientKey[]): boolean {
  return tracked.some((key) => entered[key] != null);
}

function isUnchangedPrefill({ entered, prefilled }: MealKindInput, tracked: NutrientKey[]): boolean {
  const known = knownValues(entered);
  return tracked.every((key) => known[key] === prefilled[key]);
}

function withoutPrefill({ entered, prefilled }: MealKindInput): EnteredValues {
  const kept = Object.entries(entered).filter(([key]) => !(key in prefilled));
  return Object.fromEntries(kept);
}

function prefillFrom(portions: Portion[], tracked: NutrientKey[]): NutrientValues {
  // The totals of no Portions are 0, not unknown.
  if (portions.length === 0) return {};
  const totals = portionTotals(portions, tracked);
  const known = totals.flatMap((total) => (total.state === 'unknown' ? [] : [[total.nutrient, roundEntered(total.value)]]));
  return Object.fromEntries(known);
}
