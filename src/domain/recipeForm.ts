import type { Ingredient, Recipe, RecipeDraft } from './recipes';
import { amountOf, inBaseUnit, type AmountInput } from './units';

export type IngredientRow = { ingredient: Ingredient; input: AmountInput };

/** The Recipe editor's fields. */
export type RecipeForm = { name: string; servings: number; rows: IngredientRow[] };

export function ingredientRow(ingredient: Ingredient): IngredientRow {
  const amount = ingredient.kind === 'food' ? ingredient.amount : ingredient.servings;
  const input = inBaseUnit(amount);
  return { ingredient, input };
}

function ingredientOfRow(row: IngredientRow): Ingredient | undefined {
  const amount = amountOf(row.input);
  if (amount === undefined) return undefined;
  const { ingredient } = row;
  if (ingredient.kind === 'food') return { ...ingredient, amount };
  return { ...ingredient, servings: amount };
}

/** The edited Recipe, or `undefined` while a row has no valid amount. */
export function recipeFromForm<T extends Recipe | RecipeDraft>(recipe: T, form: RecipeForm): T | undefined {
  const ingredients = form.rows.map(ingredientOfRow);
  if (!ingredients.every((ingredient): ingredient is Ingredient => ingredient !== undefined)) return undefined;
  return { ...recipe, name: form.name.trim(), servings: form.servings, ingredients };
}
