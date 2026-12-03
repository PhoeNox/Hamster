<script lang="ts">
  import { liveQuery } from 'dexie';
  import { untrack } from 'svelte';
  import type { Food } from '../domain/foods';
  import { nutrientCatalog, type NutrientKey } from '../domain/nutrients';
  import { nutrientsPerServing, wouldCycle, type Ingredient, type Recipe } from '../domain/recipes';
  import { deleteRecipe, foodsById, recipesById, saveRecipe } from '../storage/db';
  import { formatNumber, nutrientName, t } from '../i18n/i18n.svelte';
  import FoodSearch from './FoodSearch.svelte';
  import DeleteBlocked from './DeleteBlocked.svelte';
  import RecipeSearch from './RecipeSearch.svelte';

  let {
    recipe,
    trackedNutrients,
    onDone,
    onDuplicate,
  }: {
    recipe: Recipe;
    trackedNutrients: NutrientKey[];
    onDone: () => void;
    onDuplicate: (recipe: Recipe) => void;
  } = $props();

  const initial = untrack(() => $state.snapshot(recipe));
  let name = $state(initial.name);
  let servings = $state(initial.servings);
  let ingredients = $state<Ingredient[]>(initial.ingredients);

  let adding = $state<'food' | 'recipe'>();
  let pickedFood = $state.raw<Food>();
  let pickedQuantity = $state(100);
  let pickedServingIndex = $state(-1);
  let blockedBy = $state.raw<Recipe[]>([]);

  const foods = liveQuery(() => foodsById());
  const recipes = liveQuery(() => recipesById());

  const draft = $derived<Recipe>({ id: initial.id, name: name.trim(), servings, ingredients: $state.snapshot(ingredients) });
  const cycle = $derived($recipes ? wouldCycle(draft, $recipes) : false);
  const perServing = $derived(
    $foods && $recipes && !cycle ? nutrientsPerServing(draft, trackedNutrients, $foods, $recipes) : undefined,
  );

  function pickFood(food: Food) {
    pickedFood = food;
    pickedQuantity = 100;
    pickedServingIndex = -1;
  }

  function addPickedFood(food: Food) {
    const servingAmount = food.servings[pickedServingIndex]?.amount ?? 1;
    ingredients.push({ kind: 'food', foodId: food.id, amount: pickedQuantity * servingAmount });
    pickedFood = undefined;
    adding = undefined;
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
    const result = await deleteRecipe(initial.id);
    blockedBy = result.blockedBy;
    if (blockedBy.length === 0) onDone();
  }
</script>

<form onsubmit={save}>
  <header>
    <h1>{initial.name || t('newRecipe')}</h1>
    <div class="actions">
      <button type="button" onclick={() => onDuplicate(initial)}>{t('duplicate')}</button>
      <button type="button" onclick={onDone}>{t('cancel')}</button>
    </div>
  </header>

  <main>
    <label>
      {t('name')}
      <input bind:value={name} required />
    </label>

    <label>
      {t('yieldedServings')}
      <input type="number" min="0.01" step="any" bind:value={servings} required />
    </label>

    {#if $foods && $recipes}
      <fieldset>
        <legend>{t('ingredients')}</legend>
        {#each ingredients as ingredient, index (ingredient)}
          <div class="ingredient">
            {#if ingredient.kind === 'food'}
              {@const food = $foods.get(ingredient.foodId)!}
              <span>{food.name}</span>
              <input type="number" min="0" step="any" bind:value={ingredient.amount} required aria-label={t('amount')} />
              <span>{food.baseUnit}</span>
            {:else}
              <span>{$recipes.get(ingredient.recipeId)!.name}</span>
              <input type="number" min="0" step="any" bind:value={ingredient.servings} required aria-label={t('amount')} />
              <span>{t('recipeServings')}</span>
            {/if}
            <button type="button" aria-label={t('removeIngredient')} onclick={() => removeIngredient(index)}>×</button>
          </div>
        {/each}

        {#if pickedFood}
          {@const food = pickedFood}
          <div class="ingredient">
            <span>{food.name}</span>
            <input type="number" min="0" step="any" bind:value={pickedQuantity} aria-label={t('amount')} />
            <select bind:value={pickedServingIndex} aria-label={t('servings')}>
              <option value={-1}>{food.baseUnit}</option>
              {#each food.servings as serving, servingIndex (servingIndex)}
                <option value={servingIndex}>{serving.name}</option>
              {/each}
            </select>
            <button type="button" onclick={() => addPickedFood(food)}>{t('add')}</button>
          </div>
        {:else if adding === 'food'}
          <FoodSearch {trackedNutrients} onPick={pickFood} />
        {:else if adding === 'recipe'}
          <RecipeSearch onPick={addRecipe} />
        {:else}
          <div class="actions">
            <button type="button" onclick={() => (adding = 'food')}>{t('addFood')}</button>
            <button type="button" onclick={() => (adding = 'recipe')}>{t('addRecipe')}</button>
          </div>
        {/if}
      </fieldset>
    {/if}

    {#if cycle}
      <p role="alert">{t('recipeCycle')}</p>
    {/if}

    {#if perServing}
      <fieldset>
        <legend>{t('nutrientsPerServing')}</legend>
        <dl>
          {#each trackedNutrients as key (key)}
            <dt>{nutrientName(key)}</dt>
            <dd>
              {formatNumber(perServing.total[key] ?? 0)} {nutrientCatalog[key].unit}
              {#if perServing.missing[key]}
                <span class="incomplete">{t('incomplete')} ({perServing.missing[key]})</span>
              {/if}
            </dd>
          {/each}
        </dl>
      </fieldset>
    {/if}

    <button type="submit" disabled={cycle}>{t('save')}</button>
    <button type="button" onclick={remove}>{t('deleteRecipe')}</button>
    <DeleteBlocked {blockedBy} />
  </main>
</form>

<style>
  main {
    display: grid;
    gap: 1rem;
  }

  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }

  label input[type='number'] {
    width: 7rem;
  }

  fieldset {
    display: grid;
    gap: 0.5rem;
    border: 1px solid var(--muted);
    border-radius: 0.5rem;
  }

  .actions {
    display: flex;
    gap: 0.5rem;
  }

  .ingredient {
    display: grid;
    grid-template-columns: 1fr 6rem auto auto;
    align-items: center;
    gap: 0.5rem;
  }

  dl {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.25rem 1rem;
    margin: 0;
  }

  dd {
    margin: 0;
    text-align: end;
  }

  .incomplete,
  [role='alert'] {
    color: var(--muted);
  }
</style>
