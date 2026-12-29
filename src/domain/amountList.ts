import { portionOf, type Portion } from './diary';
import { roundEntered, type Food } from './foods';
import { ingredientFood, ingredientRecipe, type Catalog } from './catalog';
import type { Ingredient, Recipe } from './recipes';
import { amountOf, foodUnits, inBaseUnit, type AmountInput, type Units } from './units';

/** One item of an Amount list with the amount as entered. */
export type AmountRow<T> = { item: T; input: AmountInput };

/** What an item shows in its row: its name and the Units its amount is entered in. */
export type AmountRowView = { name: string; units: Units };

/** How an Amount list handles one kind of item: Portions of a Meal or Ingredients of a Recipe. */
export type AmountKind<T> = {
  amountOf(item: T): number;
  withAmount(item: T, amount: number): T;
  ofFood(food: Food, amount: number): T;
  /** Present when the list also takes Recipes; a picked Recipe starts at one Serving. */
  ofRecipe?: (recipe: Recipe) => T;
  view(item: T, catalog: Catalog): AmountRowView;
};

export const portionAmounts: AmountKind<Portion> = {
  amountOf: (portion) => portion.amount,
  withAmount: (portion, amount) => ({ ...portion, amount }),
  ofFood: portionOf,
  // A Portion keeps its own name and Base Unit; only the Servings come from its Food, if it still exists.
  view: (portion, catalog) => {
    const servings = catalog.food(portion.foodId)?.servings ?? [];
    const units = foodUnits(portion.baseUnit, servings);
    return { name: portion.name, units };
  },
};

export const ingredientAmounts: AmountKind<Ingredient> = {
  amountOf: (ingredient) => (ingredient.kind === 'food' ? ingredient.amount : ingredient.servings),
  withAmount: (ingredient, amount) =>
    ingredient.kind === 'food' ? { ...ingredient, amount } : { ...ingredient, servings: amount },
  ofFood: (food, amount) => ({ kind: 'food', foodId: food.id, amount }),
  ofRecipe: (recipe) => ({ kind: 'recipe', recipeId: recipe.id, servings: 1 }),
  view: (ingredient, catalog) => {
    if (ingredient.kind === 'recipe') {
      const nested = ingredientRecipe(catalog, ingredient.recipeId);
      return { name: nested.name, units: { kind: 'recipeServings' } };
    }
    const food = ingredientFood(catalog, ingredient.foodId);
    const units = foodUnits(food.baseUnit, food.servings);
    return { name: food.name, units };
  },
};

/** Opens an item in its Base Unit, or a Recipe in its Servings. */
export function amountRow<T>(kind: AmountKind<T>, item: T): AmountRow<T> {
  return { item, input: inBaseUnit(kind.amountOf(item)) };
}

/** The items with their entered amounts, or `undefined` while a row has no valid amount. */
export function amountItems<T>(kind: AmountKind<T>, rows: AmountRow<T>[]): T[] | undefined {
  const items: T[] = [];
  for (const row of rows) {
    const amount = amountOf(row.input);
    if (amount === undefined) return undefined;
    items.push(kind.withAmount(row.item, amount));
  }
  return items;
}

/** The row with its quantity scaled from one amount to another, in the Unit it was entered in. */
export function scaledRow<T>(row: AmountRow<T>, fromAmount: number, toAmount: number): AmountRow<T> {
  const { quantity } = row.input;
  if (quantity === null) return row;
  const scaled = roundEntered((quantity * toAmount) / fromAmount);
  const input = { ...row.input, quantity: scaled };
  return { ...row, input };
}
