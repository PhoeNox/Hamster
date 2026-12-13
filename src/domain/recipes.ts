import { portionOf, portionTotals, type Meal, type MealDraft, type Occasion, type Portion } from './diary';
import type { Food } from './foods';
import type { NutrientKey, Totals } from './nutrients';

export type Ingredient =
  | { kind: 'food'; foodId: string; amount: number }
  | { kind: 'recipe'; recipeId: string; servings: number };

export type Recipe = { id: string; name: string; servings: number; ingredients: Ingredient[] };

export type RecipeDraft = Omit<Recipe, 'id'>;

/** The stored Foods and Recipes by id. */
export type Catalog = { foods: Map<string, Food>; recipes: Map<string, Recipe> };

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

export function wouldCycle(recipe: Recipe | RecipeDraft, recipes: Map<string, Recipe>): boolean {
  if (!('id' in recipe)) return false;
  const pending = nestedRecipeIds(recipe.ingredients);
  const visited = new Set<string>();
  for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
    if (id === recipe.id) return true;
    if (visited.has(id)) continue;
    visited.add(id);
    const ingredients = recipes.get(id)?.ingredients ?? [];
    pending.push(...nestedRecipeIds(ingredients));
  }
  return false;
}

export function ingredientFood(foodId: string, foods: Map<string, Food>): Food {
  const food = foods.get(foodId);
  if (!food) throw new Error(`Food ${foodId} is missing`);
  return food;
}

export function ingredientRecipe(recipeId: string, recipes: Map<string, Recipe>): Recipe {
  const recipe = recipes.get(recipeId);
  if (!recipe) throw new Error(`Recipe ${recipeId} is missing`);
  return recipe;
}

export function resolve(
  recipe: RecipeDraft,
  servingsEaten: number,
  foods: Map<string, Food>,
  recipes: Map<string, Recipe>,
): Portion[] {
  const factor = servingsEaten / recipe.servings;
  return recipe.ingredients.flatMap((ingredient) => {
    if (ingredient.kind === 'food') {
      const food = ingredientFood(ingredient.foodId, foods);
      return [portionOf(food, ingredient.amount * factor)];
    }
    const nested = ingredientRecipe(ingredient.recipeId, recipes);
    return resolve(nested, ingredient.servings * factor, foods, recipes);
  });
}

export function logRecipe(
  id: string,
  recipe: Recipe,
  servingsEaten: number,
  foods: Map<string, Food>,
  recipes: Map<string, Recipe>,
  time: string,
  occasion: Occasion,
): Meal {
  const portions = resolve(recipe, servingsEaten, foods, recipes);
  return { id, kind: 'meal', time, occasion, name: recipe.name, recipeId: recipe.id, portions };
}

export function recipeFromMeal(id: string, meal: MealDraft): Recipe {
  const ingredients = meal.portions.map((portion): Ingredient => ({ kind: 'food', foodId: portion.foodId, amount: portion.amount }));
  return { id, name: meal.name, servings: 1, ingredients };
}

export function deletedFoodsOf(meal: MealDraft, foods: Map<string, Food>): string[] {
  const deleted = meal.portions.filter((portion) => !foods.has(portion.foodId));
  return deleted.map((portion) => portion.name);
}

export function nutrientsPerServing(
  recipe: RecipeDraft,
  tracked: NutrientKey[],
  foods: Map<string, Food>,
  recipes: Map<string, Recipe>,
): Totals {
  const portions = resolve(recipe, 1, foods, recipes);
  return portionTotals(portions, tracked);
}
