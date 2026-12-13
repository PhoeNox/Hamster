import type { Ingredient, Recipe, RecipeDraft } from './recipes';

/** The Recipe editor's fields; `ingredients` is `undefined` while an Ingredient has no valid amount. */
export type RecipeForm = { name: string; servings: number; ingredients: Ingredient[] | undefined };

/** The edited Recipe, or `undefined` while an Ingredient has no valid amount. */
export function recipeFromForm<T extends Recipe | RecipeDraft>(recipe: T, form: RecipeForm): T | undefined {
  const { name, servings, ingredients } = form;
  if (!ingredients) return undefined;
  return { ...recipe, name: name.trim(), servings, ingredients };
}
