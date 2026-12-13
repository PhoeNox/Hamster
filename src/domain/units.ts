import type { Serving } from './foods';

export type Unit = 'baseUnit' | Serving;

export type AmountInput = { quantity: number; unit: Unit };

export const initialAmount = 100;

export function inBaseUnit(amount: number): AmountInput {
  return { quantity: amount, unit: 'baseUnit' };
}

export function amountOf(input: AmountInput): number {
  const factor = input.unit === 'baseUnit' ? 1 : input.unit.amount;
  return input.quantity * factor;
}

export function switchUnit(input: AmountInput, unit: Unit): AmountInput {
  if (unit === 'baseUnit') {
    const amount = amountOf(input);
    return inBaseUnit(amount);
  }
  return { quantity: 1, unit };
}
