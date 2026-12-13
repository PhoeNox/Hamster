import type { Food } from './foods';
import type { Recipe } from './recipes';

/** The stored Foods and Recipes, looked up by id. */
export type Catalog = {
  /** The Food with this id; `undefined` for a deleted one. */
  food(id: string): Food | undefined;
  /** The Recipe with this id; `undefined` for a deleted one. */
  recipe(id: string): Recipe | undefined;
};

export function catalogOf(foods: Food[], recipes: Recipe[]): Catalog {
  const foodPairs = foods.map((food): [string, Food] => [food.id, food]);
  const recipePairs = recipes.map((recipe): [string, Recipe] => [recipe.id, recipe]);
  const foodsById = new Map(foodPairs);
  const recipesById = new Map(recipePairs);
  return {
    food: (id) => foodsById.get(id),
    recipe: (id) => recipesById.get(id),
  };
}

/** The Food an Ingredient uses; it exists, since a used Food is not deleted, so a missing one fails. */
export function ingredientFood(catalog: Catalog, foodId: string): Food {
  const food = catalog.food(foodId);
  if (!food) throw new Error(`Food ${foodId} is missing`);
  return food;
}

/** The Recipe an Ingredient uses; it exists, since a used Recipe is not deleted, so a missing one fails. */
export function ingredientRecipe(catalog: Catalog, recipeId: string): Recipe {
  const recipe = catalog.recipe(recipeId);
  if (!recipe) throw new Error(`Recipe ${recipeId} is missing`);
  return recipe;
}
