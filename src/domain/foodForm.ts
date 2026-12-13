import { knownValues, rescaleValues, type BaseUnit, type EnteredValues, type Food, type FoodDraft, type Serving } from './foods';

export const per100Amount = 100;

/**
 * The Food editor's fields: `entered` holds the values per `reference`, a Serving or 100 Base Units when `null`.
 * `exactPer100` holds the unrounded values per 100 Base Units that `entered` was shown from,
 * so switching the reference back and forth does not drift the values through rounding.
 */
export type FoodForm = {
  name: string;
  baseUnit: BaseUnit;
  entered: EnteredValues;
  exactPer100: EnteredValues;
  servings: Serving[];
  reference: Serving | null;
  barcode: string;
};

export function foodForm(food: Food | FoodDraft): FoodForm {
  const { name, baseUnit, per100, servings } = food;
  return { name, baseUnit, entered: { ...per100 }, exactPer100: { ...per100 }, servings, reference: null, barcode: food.barcode ?? '' };
}

function referenceAmount(reference: Serving | null): number {
  return reference === null ? per100Amount : reference.amount;
}

/** Rescales and rounds `values`; an unchanged or missing amount keeps them as they are. */
function rescale(values: EnteredValues, fromAmount: number, toAmount: number): EnteredValues {
  return fromAmount > 0 && fromAmount !== toAmount ? rescaleValues(values, fromAmount, toAmount) : values;
}

/** The values per 100 Base Units: the exact ones where `entered` still shows them, the rescaled `entered` ones elsewhere. */
function valuesPer100(form: FoodForm): EnteredValues {
  const amount = referenceAmount(form.reference);
  const shown = rescale(form.exactPer100, per100Amount, amount);
  const rescaled = rescale(form.entered, amount, per100Amount);
  const keys = Object.keys(form.entered) as (keyof EnteredValues)[];
  return Object.fromEntries(keys.map((key) => [key, form.entered[key] === shown[key] ? form.exactPer100[key] : rescaled[key]]));
}

/** Shows the values per `next` instead; a reference without an amount keeps them as they are. */
export function switchReference(form: FoodForm, next: Serving | null): FoodForm {
  const exactPer100 = valuesPer100(form);
  const entered = rescale(exactPer100, per100Amount, referenceAmount(next));
  return { ...form, entered: { ...entered }, exactPer100, reference: next };
}

export function foodFromForm<T extends Food | FoodDraft>(food: T, form: FoodForm): T {
  const per100 = knownValues(valuesPer100(form));
  const barcode = form.barcode.trim() || undefined;
  return { ...food, name: form.name.trim(), baseUnit: form.baseUnit, per100, servings: form.servings, barcode };
}
