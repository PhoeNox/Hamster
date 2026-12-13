<script lang="ts">
  import { liveQuery } from 'dexie';
  import { untrack } from 'svelte';
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { amountOf, inBaseUnit, type AmountInput } from '../domain/units';
  import {
    ingredientFood,
    ingredientRecipe,
    nutrientsPerServing,
    wouldCycle,
    type Ingredient,
    type Recipe,
    type RecipeDraft,
  } from '../domain/recipes';
  import { deleteRecipe, foodsById, recipesById, saveRecipe } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import AmountList from './AmountList.svelte';
  import FoodPicker from './FoodPicker.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import DeleteBlocked from './DeleteBlocked.svelte';
  import NutrientTotals from './NutrientTotals.svelte';
  import RecipeSearch from './RecipeSearch.svelte';

  type IngredientRow = { ingredient: Ingredient; input: AmountInput };

  let {
    recipe,
    trackedNutrients,
    language,
    onDone,
    onDuplicate,
  }: {
    recipe: Recipe | RecipeDraft;
    trackedNutrients: NutrientKey[];
    language: Language;
    onDone: () => void;
    onDuplicate: (recipe: RecipeDraft) => void;
  } = $props();

  const initial = untrack(() => $state.snapshot(recipe));
  let name = $state(initial.name);
  let servings = $state(initial.servings);
  let rows = $state<IngredientRow[]>(initial.ingredients.map(rowOf));

  let adding = $state<'food' | 'recipe'>();
  let pickedFood = $state.raw<Food>();
  let blockedBy = $state.raw<Recipe[]>([]);

  const foods = liveQuery(() => foodsById());
  const recipes = liveQuery(() => recipesById());

  const ingredients = $derived(rows.map(ingredientOfRow));
  const draft = $derived.by((): Recipe | RecipeDraft | undefined => {
    if (!ingredients.every((ingredient): ingredient is Ingredient => ingredient !== undefined)) return undefined;
    return { ...initial, name: name.trim(), servings, ingredients };
  });
  const formValues = $derived(JSON.stringify(draft));
  const pristineFormValues = untrack(() => formValues);
  const cycle = $derived(draft && $recipes ? wouldCycle(draft, $recipes) : false);
  const perServing = $derived(
    draft && $foods && $recipes && !cycle ? nutrientsPerServing(draft, trackedNutrients, $foods, $recipes) : undefined,
  );

  function rowOf(ingredient: Ingredient): IngredientRow {
    const amount = ingredient.kind === 'food' ? ingredient.amount : ingredient.servings;
    const input = inBaseUnit(amount);
    return { ingredient, input };
  }

  function ingredientOfRow(row: IngredientRow): Ingredient | undefined {
    const amount = amountOf(row.input);
    if (amount === undefined) return undefined;
    const ingredient = $state.snapshot(row.ingredient);
    if (ingredient.kind === 'food') return { ...ingredient, amount };
    return { ...ingredient, servings: amount };
  }

  function viewOf(row: IngredientRow, foods: Map<string, Food>, recipes: Map<string, Recipe>) {
    const { ingredient } = row;
    if (ingredient.kind === 'recipe') {
      const nested = ingredientRecipe(ingredient.recipeId, recipes);
      return { name: nested.name, baseUnit: t('recipeServings'), servings: [] };
    }
    const food = ingredientFood(ingredient.foodId, foods);
    return { name: food.name, baseUnit: food.baseUnit, servings: food.servings };
  }

  function pickFood(food: Food) {
    pickedFood = food;
    adding = undefined;
  }

  function addFood(food: Food, amount: number) {
    const row = rowOf({ kind: 'food', foodId: food.id, amount });
    rows.push(row);
  }

  function addRecipe(nested: Recipe) {
    const row = rowOf({ kind: 'recipe', recipeId: nested.id, servings: 1 });
    rows.push(row);
    adding = undefined;
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!draft) throw new Error('Saved a Recipe with an invalid amount');
    const result = await saveRecipe(draft);
    if (!result.cycle) onDone();
  }

  async function remove() {
    if (!('id' in initial)) throw new Error('Deleted a Recipe that was never saved');
    const result = await deleteRecipe(initial.id);
    blockedBy = result.blockedBy;
    if (blockedBy.length === 0) onDone();
  }
</script>

{#snippet deleteButton()}
  <button type="button" class="destructive" onclick={remove}>{t('deleteRecipe')}</button>
  <DeleteBlocked {blockedBy} />
{/snippet}

{#if adding === 'food'}
  <FoodPicker title={t('addFood')} {trackedNutrients} {language} onPick={pickFood} onCancel={() => (adding = undefined)} />
{:else}
  <form onsubmit={save}>
    <FullScreenPage
      title={initial.name || t('newRecipe')}
      onCancel={onDone}
      dirty={formValues !== pristineFormValues}
      destructive={'id' in initial ? deleteButton : undefined}
    >
      <label>
        {t('name')}
        <input bind:value={name} required />
      </label>

      <label>
        {t('yieldedServings')}
        <input type="number" inputmode="decimal" min="0.01" step="any" bind:value={servings} required />
      </label>

      {#if perServing}
        <fieldset class="card">
          <legend>{t('nutrientsPerServing')}</legend>
          <NutrientTotals totals={perServing} {trackedNutrients} />
        </fieldset>
      {/if}

      {#if $foods && $recipes}
        {@const loadedFoods = $foods}
        {@const loadedRecipes = $recipes}
        <AmountList
          legend={t('ingredients')}
          bind:rows
          view={(row) => viewOf(row, loadedFoods, loadedRecipes)}
          removeLabel={t('removeIngredient')}
          bind:pickedFood
          onAdd={addFood}
        >
          {#snippet addButtons()}
            {#if adding === 'recipe'}
              <RecipeSearch onPick={addRecipe} />
            {:else}
              <div class="add">
                <button type="button" onclick={() => (adding = 'food')}>{t('addFood')}</button>
                <button type="button" onclick={() => (adding = 'recipe')}>{t('addRecipe')}</button>
              </div>
            {/if}
          {/snippet}
        </AmountList>
      {/if}

      {#if cycle}
        <p role="alert">{t('recipeCycle')}</p>
      {/if}

      {#snippet actions()}
        <button type="button" onclick={() => onDuplicate(initial)}>{t('duplicate')}</button>
        <button type="submit" class="primary" disabled={!draft || cycle}>{t('save')}</button>
      {/snippet}
    </FullScreenPage>
  </form>
{/if}

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }

  label input[type='number'] {
    width: 7rem;
  }

  .add {
    display: flex;
    gap: var(--space-2);
  }

  [role='alert'] {
    color: var(--muted);
  }
</style>
