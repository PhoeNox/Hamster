import { knownValues, rescaleValues, type BaseUnit, type EnteredValues, type Food, type FoodDraft, type Serving } from './foods';

export const per100Amount = 100;

/** The Food editor's fields: `entered` holds the values per `reference`, a Serving or 100 Base Units when `null`. */
export type FoodForm = {
  name: string;
  baseUnit: BaseUnit;
  entered: EnteredValues;
  servings: Serving[];
  reference: Serving | null;
  barcode: string;
};

export function foodForm(food: Food | FoodDraft): FoodForm {
  const { name, baseUnit, per100, servings } = food;
  return { name, baseUnit, entered: per100, servings, reference: null, barcode: food.barcode ?? '' };
}

function referenceAmount(reference: Serving | null): number {
  return reference === null ? per100Amount : reference.amount;
}

/** Shows the values per `next` instead; a reference without an amount keeps them as they are. */
export function switchReference(form: FoodForm, next: Serving | null): FoodForm {
  const from = referenceAmount(form.reference);
  const entered = from > 0 ? rescaleValues(form.entered, from, referenceAmount(next)) : form.entered;
  return { ...form, entered, reference: next };
}

export function foodFromForm<T extends Food | FoodDraft>(food: T, form: FoodForm): T {
  const { reference, entered } = form;
  const enteredPer100 = reference ? rescaleValues(entered, reference.amount, per100Amount) : entered;
  const per100 = knownValues(enteredPer100);
  const barcode = form.barcode.trim() || undefined;
  return { ...food, name: form.name.trim(), baseUnit: form.baseUnit, per100, servings: form.servings, barcode };
}
