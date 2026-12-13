import { portionOf, type Portion } from './diary';
import type { Food } from './foods';
import { ingredientFood, ingredientRecipe, type Ingredient, type Recipe } from './recipes';
import { amountOf, inBaseUnit, type AmountInput, type Units } from './units';

/** One item of an Amount list with the amount as entered. */
export type AmountRow<T> = { item: T; input: AmountInput };

/** The stored Foods and Recipes by id, for what an item shows. */
export type Catalog = { foods: Map<string, Food>; recipes: Map<string, Recipe> };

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

function foodUnits(food: { baseUnit: Food['baseUnit'] }, servings: Food['servings']): Units {
  return { kind: 'food', baseUnit: food.baseUnit, servings };
}

export const portionAmounts: AmountKind<Portion> = {
  amountOf: (portion) => portion.amount,
  withAmount: (portion, amount) => ({ ...portion, amount }),
  ofFood: portionOf,
  // A Portion keeps its own name and Base Unit; only the Servings come from its Food, if it still exists.
  view: (portion, { foods }) => ({
    name: portion.name,
    units: foodUnits(portion, foods.get(portion.foodId)?.servings ?? []),
  }),
};

export const ingredientAmounts: AmountKind<Ingredient> = {
  amountOf: (ingredient) => (ingredient.kind === 'food' ? ingredient.amount : ingredient.servings),
  withAmount: (ingredient, amount) =>
    ingredient.kind === 'food' ? { ...ingredient, amount } : { ...ingredient, servings: amount },
  ofFood: (food, amount) => ({ kind: 'food', foodId: food.id, amount }),
  ofRecipe: (recipe) => ({ kind: 'recipe', recipeId: recipe.id, servings: 1 }),
  view: (ingredient, { foods, recipes }) => {
    if (ingredient.kind === 'recipe') {
      const nested = ingredientRecipe(ingredient.recipeId, recipes);
      return { name: nested.name, units: { kind: 'recipeServings' } };
    }
    const food = ingredientFood(ingredient.foodId, foods);
    return { name: food.name, units: foodUnits(food, food.servings) };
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
