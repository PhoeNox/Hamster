import { portionTotals, type Meal, type MealDraft, type Occasion, type Portion } from './diary';
import { knownValues, rescaleValues, roundEntered, type EnteredValues, type NutrientValues } from './foods';
import type { NutrientKey } from './nutrients';

/** What a Meal holds: directly entered Nutrients, or Portions of Foods. */
export type MealContent = 'nutrients' | 'foods';

/**
 * The Meal editor's fields, with the input of both contents; `content` is the one shown.
 * `servings` is `undefined` while not a positive number, `portions` while a Portion has no valid amount.
 */
export type MealForm = {
  name: string;
  time: string;
  occasion: Occasion;
  servings: number | undefined;
  content: MealContent;
  entered: EnteredValues;
  portions: Portion[] | undefined;
};

/** What switching the content reads; `prefilled` holds the values the last switch filled in from the Foods. */
export type MealContentInput = Pick<MealForm, 'content' | 'entered' | 'portions'> & { prefilled: NutrientValues };

export function mealContentOf(meal: MealDraft): MealContent {
  return meal.nutrients ? 'nutrients' : 'foods';
}

/** The edited Meal, holding only the content shown, or `undefined` while the Servings or a shown Portion have no valid amount. */
export function mealFromForm(meal: Meal | MealDraft, form: MealForm): Meal | MealDraft | undefined {
  const { time, occasion, servings } = form;
  if (servings === undefined) return undefined;
  const name = form.name.trim();
  if (form.content === 'nutrients') {
    const { portions, recipeId, ...kept } = meal;
    const nutrients = knownValues(form.entered);
    return { ...kept, name, time, occasion, servings, nutrients };
  }
  if (!form.portions) return undefined;
  const { nutrients, ...kept } = meal;
  return { ...kept, name, time, occasion, servings, portions: form.portions };
}

/** The entered and prefilled Nutrients for a changed count of Servings, scaled alike so that an unchanged prefill stays one. */
export function scaleNutrients(
  { entered, prefilled }: Pick<MealContentInput, 'entered' | 'prefilled'>,
  fromServings: number,
  toServings: number,
): Pick<MealContentInput, 'entered' | 'prefilled'> {
  const scaledEntered = rescaleValues(entered, fromServings, toServings);
  const scaledPrefill = rescaleValues(prefilled, fromServings, toServings);
  return { entered: scaledEntered, prefilled: scaledPrefill };
}

/**
 * Whether saving would keep nothing the user sees: the content shown is empty, while the hidden one, which is dropped, has input.
 * Nutrients shown are empty without a value of a Tracked Nutrient; hidden ones are input with any value.
 */
export function losesAllInput(
  { content, entered, portions }: Pick<MealForm, 'content' | 'entered' | 'portions'>,
  tracked: NutrientKey[],
): boolean {
  const hasFoods = portions?.length !== 0;
  if (content === 'nutrients') return hasFoods && !hasValue(entered, tracked);
  const hasNutrients = Object.keys(knownValues(entered)).length > 0;
  return hasNutrients && !hasFoods;
}

/**
 * Shows the other content. While no Tracked Nutrient has a value, they start with the totals of the Portions;
 * a prefill the user left unchanged is no input, so switching back empties it again.
 * Values of untracked Nutrients, which the editor does not show, are kept and do not count.
 */
export function switchContent(
  input: MealContentInput,
  next: MealContent,
  tracked: NutrientKey[],
): Omit<MealContentInput, 'portions'> {
  if (next === 'foods') {
    const entered = isUnchangedPrefill(input, tracked) ? withoutPrefill(input) : input.entered;
    return { content: next, entered, prefilled: {} };
  }
  if (hasValue(input.entered, tracked)) return { content: next, entered: input.entered, prefilled: {} };
  const prefilled = prefillFrom(input.portions ?? [], tracked);
  return { content: next, entered: { ...input.entered, ...prefilled }, prefilled };
}

function hasValue(entered: EnteredValues, tracked: NutrientKey[]): boolean {
  return tracked.some((key) => entered[key] != null);
}

function isUnchangedPrefill({ entered, prefilled }: MealContentInput, tracked: NutrientKey[]): boolean {
  const known = knownValues(entered);
  return tracked.every((key) => known[key] === prefilled[key]);
}

function withoutPrefill({ entered, prefilled }: MealContentInput): EnteredValues {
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
