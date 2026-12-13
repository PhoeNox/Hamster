import type { BaseUnit, Serving } from './foods';

export type Unit = 'baseUnit' | Serving;

/** The Units an amount is entered in: a Food's Base Unit and Servings, or a Recipe's Servings alone. */
export type Units = { kind: 'food'; baseUnit: BaseUnit; servings: Serving[] } | { kind: 'recipeServings' };

export function foodUnits(baseUnit: BaseUnit, servings: Serving[]): Units {
  return { kind: 'food', baseUnit, servings };
}

export type AmountInput = { quantity: number | null; unit: Unit };

export function inBaseUnit(amount: number): AmountInput {
  return { quantity: amount, unit: 'baseUnit' };
}

export const initialAmount = 100;

export function initialInput(): AmountInput {
  return inBaseUnit(initialAmount);
}

export function positiveQuantity(quantity: number | null): number | undefined {
  if (quantity === null || Number.isNaN(quantity) || quantity <= 0) return undefined;
  return quantity;
}

export function amountOf(input: AmountInput): number | undefined {
  const quantity = positiveQuantity(input.quantity);
  if (quantity === undefined) return undefined;
  const factor = input.unit === 'baseUnit' ? 1 : input.unit.amount;
  return quantity * factor;
}

export function switchUnit(input: AmountInput, unit: Unit): AmountInput {
  if (unit === 'baseUnit') {
    const amount = amountOf(input);
    if (amount === undefined) return { ...input, unit };
    return inBaseUnit(amount);
  }
  return { quantity: 1, unit };
}
