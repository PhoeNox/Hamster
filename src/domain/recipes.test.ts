import { describe, expect, it } from 'vitest';
import type { Food } from './foods';
import {
  deletedFoodsOf,
  duplicateRecipe,
  logRecipe,
  nutrientsPerServing,
  recipeFromMeal,
  resolve,
  usagesOf,
  wouldCycle,
  type Ingredient,
  type Recipe,
} from './recipes';

function recipe(id: string, ingredients: Ingredient[], servings = 1): Recipe {
  return { id, name: id, servings, ingredients };
}

function nested(recipeId: string, servings = 1): Ingredient {
  return { kind: 'recipe', recipeId, servings };
}

function food(foodId: string, amount: number): Ingredient {
  return { kind: 'food', foodId, amount };
}

function byId<T extends { id: string }>(items: T[]): Map<string, T> {
  const pairs = items.map((item): [string, T] => [item.id, item]);
  return new Map(pairs);
}

describe('wouldCycle', () => {
  it('detects a Recipe containing itself directly', () => {
    const pizza = recipe('pizza', [nested('pizza')]);

    const recipes = byId<Recipe>([]);
    expect(wouldCycle(pizza, recipes)).toBe(true);
  });

  it('detects a Recipe containing itself through saved Recipes, using its edited Ingredients', () => {
    const savedDough = recipe('dough', [nested('sauce')]);
    const sauce = recipe('sauce', [nested('pizza')]);
    const pizza = recipe('pizza', [nested('dough')]);
    const recipes = byId([savedDough, sauce, pizza]);

    const editedDough = recipe('dough', []);

    expect(wouldCycle(savedDough, recipes)).toBe(true);
    expect(wouldCycle(editedDough, recipes)).toBe(false);
  });

  it('allows the same Recipe nested twice', () => {
    const dough = recipe('dough', []);
    const half = recipe('half', [nested('dough')]);
    const pizza = recipe('pizza', [nested('dough'), nested('half')]);
    const recipes = byId([dough, half]);

    expect(wouldCycle(pizza, recipes)).toBe(false);
  });
});

const flour: Food = { id: 'flour', name: 'Flour', baseUnit: 'g', per100: { energy: 350, protein: 10 }, servings: [], source: 'custom' };
const water: Food = { id: 'water', name: 'Water', baseUnit: 'ml', per100: { energy: 0 }, servings: [], source: 'custom' };

describe('resolve', () => {
  it('resolves nested Recipes flat to Portions, scaled by the Servings eaten per yielded Servings', () => {
    const dough = recipe('dough', [food('flour', 500), food('water', 300)], 2);
    const pizza = recipe('pizza', [nested('dough', 1), food('flour', 20)], 4);
    const foods = byId([flour, water]);
    const recipes = byId([dough]);

    const portions = resolve(pizza, 2, foods, recipes);

    expect(portions).toEqual([
      { foodId: 'flour', name: 'Flour', baseUnit: 'g', amount: 125, per100: { energy: 350, protein: 10 } },
      { foodId: 'water', name: 'Water', baseUnit: 'ml', amount: 75, per100: { energy: 0 } },
      { foodId: 'flour', name: 'Flour', baseUnit: 'g', amount: 10, per100: { energy: 350, protein: 10 } },
    ]);
  });

  it('fails naming the missing Food or Recipe', () => {
    const salted = recipe('salted', [food('flour', 500), food('salt', 10)]);
    const bread = recipe('bread', [food('flour', 500), nested('dough', 1)]);
    const foods = byId([flour]);
    const recipes = byId<Recipe>([]);

    expect(() => resolve(salted, 1, foods, recipes)).toThrow('Food salt is missing');
    expect(() => resolve(bread, 1, foods, recipes)).toThrow('Recipe dough is missing');
  });
});

describe('duplicateRecipe', () => {
  it('creates an unsaved Recipe with the same Ingredients, named as a copy', () => {
    const bread = recipe('bread', [food('flour', 400)], 4);

    const copy = duplicateRecipe(bread, 'copy');

    expect(copy).toEqual({ name: 'bread (copy)', servings: 4, ingredients: [food('flour', 400)] });
  });
});

describe('logRecipe', () => {
  it('creates a Meal named after the Recipe with its Portions scaled to a fraction of the yielded Servings', () => {
    const bread = recipe('bread', [food('flour', 400), food('water', 300)], 4);
    const foods = byId([flour, water]);
    const recipes = byId<Recipe>([]);

    const meal = logRecipe('meal-1', bread, 0.5, foods, recipes, '2026-12-03T12:00', 'dinner');

    expect(meal).toEqual({
      id: 'meal-1',
      kind: 'meal',
      time: '2026-12-03T12:00',
      occasion: 'dinner',
      name: 'bread',
      recipeId: 'bread',
      portions: [
        { foodId: 'flour', name: 'Flour', baseUnit: 'g', amount: 50, per100: { energy: 350, protein: 10 } },
        { foodId: 'water', name: 'Water', baseUnit: 'ml', amount: 37.5, per100: { energy: 0 } },
      ],
    });
  });
});

describe('recipeFromMeal', () => {
  it('creates a new Recipe named after the Meal that yields one Serving of its Portions', () => {
    const bread = recipe('bread', [food('flour', 400), food('water', 300)], 4);
    const foods = byId([flour, water]);
    const recipes = byId<Recipe>([]);
    const meal = logRecipe('meal-1', bread, 0.5, foods, recipes, '2026-12-03T12:00', 'dinner');

    const saved = recipeFromMeal('recipe-1', meal);

    expect(saved).toEqual({
      id: 'recipe-1',
      name: 'bread',
      servings: 1,
      ingredients: [food('flour', 50), food('water', 37.5)],
    });
  });
});

describe('deletedFoodsOf', () => {
  it('names the Portions of a Meal whose Food no longer exists', () => {
    const bread = recipe('bread', [food('flour', 400), food('water', 300)], 4);
    const foods = byId([flour, water]);
    const recipes = byId<Recipe>([]);
    const meal = logRecipe('meal-1', bread, 1, foods, recipes, '2026-12-03T12:00', 'dinner');
    const remaining = byId([water]);

    const deleted = deletedFoodsOf(meal, remaining);

    expect(deleted).toEqual(['Flour']);
  });
});

describe('nutrientsPerServing', () => {
  it('sums the Nutrients of one Serving', () => {
    const dough = recipe('dough', [food('flour', 400), food('water', 200)], 2);
    const bread = recipe('bread', [nested('dough', 2)], 4);
    const foods = byId([flour, water]);
    const recipes = byId([dough]);

    const perServing = nutrientsPerServing(bread, ['energy', 'protein', 'fat'], foods, recipes);

    expect(perServing).toEqual([
      { nutrient: 'energy', state: 'complete', value: 350 },
      { nutrient: 'protein', state: 'incomplete', value: 10, missing: 1 },
      { nutrient: 'fat', state: 'unknown' },
    ]);
  });
});

describe('usagesOf', () => {
  it('lists the Recipes that use a Food or Recipe directly as an Ingredient', () => {
    const dough = recipe('dough', [food('flour', 500), food('water', 300)]);
    const pizza = recipe('pizza', [nested('dough'), food('flour', 20)]);
    const calzone = recipe('calzone', [nested('pizza')]);
    const recipes = [dough, pizza, calzone];

    expect(usagesOf('flour', recipes)).toEqual([dough, pizza]);
    expect(usagesOf('dough', recipes)).toEqual([pizza]);
    expect(usagesOf('calzone', recipes)).toEqual([]);
  });
});
