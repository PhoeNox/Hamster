<script lang="ts">
  import { liveQuery } from 'dexie';
  import { untrack } from 'svelte';
  import type { Food } from '../domain/foods';
  import { ingredientRow, recipeFromForm, type IngredientRow } from '../domain/recipeForm';
  import { ingredientFood, ingredientRecipe, nutrientsPerServing, wouldCycle, type Recipe, type RecipeDraft } from '../domain/recipes';
  import { deleteRecipe, foodsById, recipesById, saveRecipe } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import AmountList from './AmountList.svelte';
  import Finder from './Finder.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import DeleteAction from './DeleteAction.svelte';
  import { editorSession, refused } from './editorSession.svelte';
  import NutrientList from './NutrientList.svelte';
  import { currentSettings } from './settings.svelte';

  let {
    recipe,
    onDone,
    onDuplicate,
  }: {
    recipe: Recipe | RecipeDraft;
    onDone: () => void;
    onDuplicate: (recipe: RecipeDraft) => void;
  } = $props();

  const trackedNutrients = $derived(currentSettings().trackedNutrients);

  const initial = untrack(() => $state.snapshot(recipe));
  let name = $state(initial.name);
  let servings = $state(initial.servings);
  let rows = $state(initial.ingredients.map(ingredientRow));

  let adding = $state(false);
  let pickedFood = $state.raw<Food>();

  const foods = liveQuery(() => foodsById());
  const recipes = liveQuery(() => recipesById());

  const draft = $derived(recipeFromForm(initial, $state.snapshot({ name, servings, rows })));
  const session = editorSession(initial, {
    draft: () => draft,
    save: async (edited) => ((await saveRecipe(edited)).cycle ? refused : undefined),
    delete: deleteRecipe,
    onDone: () => onDone(),
  });
  const cycle = $derived(draft && $recipes ? wouldCycle(draft, $recipes) : false);
  const perServing = $derived(
    draft && $foods && $recipes && !cycle ? nutrientsPerServing(draft, trackedNutrients, $foods, $recipes) : undefined,
  );

  function viewOf(row: IngredientRow, foods: Map<string, Food>, recipes: Map<string, Recipe>) {
    const { ingredient } = row;
    if (ingredient.kind === 'recipe') {
      const nested = ingredientRecipe(ingredient.recipeId, recipes);
      return { name: nested.name, units: { kind: 'recipeServings' as const } };
    }
    const food = ingredientFood(ingredient.foodId, foods);
    return { name: food.name, units: { kind: 'food' as const, baseUnit: food.baseUnit, servings: food.servings } };
  }

  function pickFood(food: Food) {
    pickedFood = food;
    adding = false;
  }

  function addFood(food: Food, amount: number) {
    const row = ingredientRow({ kind: 'food', foodId: food.id, amount });
    rows.push(row);
  }

  function addRecipe(nested: Recipe) {
    const row = ingredientRow({ kind: 'recipe', recipeId: nested.id, servings: 1 });
    rows.push(row);
    adding = false;
  }
</script>

{#snippet deleteAction()}
  <DeleteAction label={t('deleteRecipe')} {session} />
{/snippet}

{#if adding}
  <Finder
    mode="pickFoodOrRecipe"
    title={t('addIngredient')}
    onPick={pickFood}
    onPickRecipe={addRecipe}
    onCancel={() => (adding = false)}
  />
{:else}
  <form onsubmit={session.save}>
    <FullScreenPage
      title={initial.name || t('newRecipe')}
      onCancel={onDone}
      dirty={session.dirty}
      destructive={session.saved ? deleteAction : undefined}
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
        <NutrientList title={t('nutrientsPerServing')} totals={perServing} />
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
            <p><button type="button" onclick={() => (adding = true)}>{t('addIngredient')}</button></p>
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

  p {
    margin: 0;
  }

  [role='alert'] {
    color: var(--muted);
  }
</style>
