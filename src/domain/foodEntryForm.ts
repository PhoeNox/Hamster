import { editFoodEntry, type FoodEntry, type FoodEntryDraft, type Occasion } from './diary';
import { amountOf, type AmountInput } from './units';

export type FoodEntryForm = { input: AmountInput; time: string; occasion: Occasion };

/** The edited Food Entry, or `undefined` without a valid amount. */
export function foodEntryFromForm<T extends FoodEntry | FoodEntryDraft>(entry: T, form: FoodEntryForm): T | undefined {
  const amount = amountOf(form.input);
  if (amount === undefined) return undefined;
  return editFoodEntry(entry, amount, form.time, form.occasion);
}
