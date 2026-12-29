import { ingredientFood, ingredientRecipe, type Catalog } from './catalog';
import { portionOf, portionTotals, type MealOfFoods, type MealOfFoodsDraft, type Occasion, type Portion } from './diary';
import type { NutrientKey, Totals } from './nutrients';

export type Ingredient =
  | { kind: 'food'; foodId: string; amount: number }
  | { kind: 'recipe'; recipeId: string; servings: number };

export type Recipe = { id: string; name: string; servings: number; ingredients: Ingredient[] };

export type RecipeDraft = Omit<Recipe, 'id'>;

export function recipeDraft(): RecipeDraft {
  return { name: '', servings: 1, ingredients: [] };
}

export function duplicateRecipe(recipe: RecipeDraft, copySuffix: string): RecipeDraft {
  const name = `${recipe.name} (${copySuffix})`;
  return { name, servings: recipe.servings, ingredients: recipe.ingredients };
}

function nestedRecipeIds(ingredients: Ingredient[]): string[] {
  return ingredients.flatMap((ingredient) => (ingredient.kind === 'recipe' ? [ingredient.recipeId] : []));
}

function ingredientId(ingredient: Ingredient): string {
  return ingredient.kind === 'food' ? ingredient.foodId : ingredient.recipeId;
}

export function usagesOf(id: string, recipes: Recipe[]): Recipe[] {
  return recipes.filter((recipe) => recipe.ingredients.some((ingredient) => ingredientId(ingredient) === id));
}

/** Whether saving `recipe` would make it an Ingredient of itself; looks up Recipes only. */
export function wouldCycle(recipe: Recipe | RecipeDraft, catalog: Pick<Catalog, 'recipe'>): boolean {
  if (!('id' in recipe)) return false;
  const pending = nestedRecipeIds(recipe.ingredients);
  const visited = new Set<string>();
  for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
    if (id === recipe.id) return true;
    if (visited.has(id)) continue;
    visited.add(id);
    const ingredients = catalog.recipe(id)?.ingredients ?? [];
    pending.push(...nestedRecipeIds(ingredients));
  }
  return false;
}

export function resolve(recipe: RecipeDraft, servingsEaten: number, catalog: Catalog): Portion[] {
  const factor = servingsEaten / recipe.servings;
  return recipe.ingredients.flatMap((ingredient) => {
    if (ingredient.kind === 'food') {
      const food = ingredientFood(catalog, ingredient.foodId);
      return [portionOf(food, ingredient.amount * factor)];
    }
    const nested = ingredientRecipe(catalog, ingredient.recipeId);
    return resolve(nested, ingredient.servings * factor, catalog);
  });
}

export function logRecipe(
  id: string,
  recipe: Recipe,
  servingsEaten: number,
  catalog: Catalog,
  time: string,
  occasion: Occasion,
): MealOfFoods {
  const portions = resolve(recipe, servingsEaten, catalog);
  return { id, kind: 'meal', time, occasion, name: recipe.name, servings: servingsEaten, recipeId: recipe.id, portions };
}

export function recipeFromMeal(id: string, meal: MealOfFoodsDraft): Recipe {
  const ingredients = meal.portions.map((portion): Ingredient => ({ kind: 'food', foodId: portion.foodId, amount: portion.amount }));
  return { id, name: meal.name, servings: meal.servings, ingredients };
}

export function deletedFoodsOf(meal: MealOfFoodsDraft, catalog: Catalog): string[] {
  const deleted = meal.portions.filter((portion) => !catalog.food(portion.foodId));
  return deleted.map((portion) => portion.name);
}

export function nutrientsPerServing(recipe: RecipeDraft, tracked: NutrientKey[], catalog: Catalog): Totals {
  const portions = resolve(recipe, 1, catalog);
  return portionTotals(portions, tracked);
}
