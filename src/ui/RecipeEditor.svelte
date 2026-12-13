<script lang="ts">
  import { liveQuery } from 'dexie';
  import { untrack } from 'svelte';
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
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
  import FoodPicker from './FoodPicker.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import Icon from './Icon.svelte';
  import DeleteBlocked from './DeleteBlocked.svelte';
  import NutrientTotals from './NutrientTotals.svelte';
  import PickedFood from './PickedFood.svelte';
  import RecipeSearch from './RecipeSearch.svelte';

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
  let ingredients = $state<Ingredient[]>(initial.ingredients);
  const formValues = $derived(JSON.stringify([name, servings, ingredients]));
  const pristineFormValues = untrack(() => formValues);

  let adding = $state<'food' | 'recipe'>();
  let pickedFood = $state.raw<Food>();
  let blockedBy = $state.raw<Recipe[]>([]);

  const foods = liveQuery(() => foodsById());
  const recipes = liveQuery(() => recipesById());

  const draft = $derived<Recipe | RecipeDraft>({ ...initial, name: name.trim(), servings, ingredients: $state.snapshot(ingredients) });
  const cycle = $derived($recipes ? wouldCycle(draft, $recipes) : false);
  const perServing = $derived(
    $foods && $recipes && !cycle ? nutrientsPerServing(draft, trackedNutrients, $foods, $recipes) : undefined,
  );

  function pickFood(food: Food) {
    pickedFood = food;
    adding = undefined;
  }

  function addPickedFood(food: Food, amount: number) {
    ingredients.push({ kind: 'food', foodId: food.id, amount });
    pickedFood = undefined;
  }

  function addRecipe(nested: Recipe) {
    ingredients.push({ kind: 'recipe', recipeId: nested.id, servings: 1 });
    adding = undefined;
  }

  function removeIngredient(index: number) {
    ingredients.splice(index, 1);
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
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
        <fieldset class="card">
          <legend>{t('ingredients')}</legend>
          {#each ingredients as ingredient, index (ingredient)}
            <div class="ingredient">
              {#if ingredient.kind === 'food'}
                {@const food = ingredientFood(ingredient.foodId, $foods)}
                <span>{food.name}</span>
                <input
                  type="number"
                  inputmode="decimal"
                  min="0"
                  step="any"
                  bind:value={ingredient.amount}
                  required
                  aria-label={t('amount')}
                />
                <span>{food.baseUnit}</span>
              {:else}
                <span>{ingredientRecipe(ingredient.recipeId, $recipes).name}</span>
                <input
                  type="number"
                  inputmode="decimal"
                  min="0"
                  step="any"
                  bind:value={ingredient.servings}
                  required
                  aria-label={t('amount')}
                />
                <span>{t('recipeServings')}</span>
              {/if}
              <button type="button" class="remove" aria-label={t('removeIngredient')} onclick={() => removeIngredient(index)}>
                <Icon name="trash" />
              </button>
            </div>
          {/each}

          {#if pickedFood}
            {@const food = pickedFood}
            <PickedFood {food} onAdd={(amount) => addPickedFood(food, amount)} />
          {:else if adding === 'recipe'}
            <RecipeSearch onPick={addRecipe} />
          {:else}
            <div class="add">
              <button type="button" onclick={() => (adding = 'food')}>{t('addFood')}</button>
              <button type="button" onclick={() => (adding = 'recipe')}>{t('addRecipe')}</button>
            </div>
          {/if}
        </fieldset>
      {/if}

      {#if cycle}
        <p role="alert">{t('recipeCycle')}</p>
      {/if}

      {#snippet actions()}
        <button type="button" onclick={() => onDuplicate(initial)}>{t('duplicate')}</button>
        <button type="submit" class="primary" disabled={cycle}>{t('save')}</button>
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

  .ingredient {
    display: grid;
    grid-template-columns: 1fr 6rem auto auto;
    align-items: center;
    gap: var(--space-2);
  }

  [role='alert'] {
    color: var(--muted);
  }
</style>
