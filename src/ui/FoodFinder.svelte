<script lang="ts">
  import { liveQuery } from 'dexie';
  import type { Snippet } from 'svelte';
  import { customFoodDraft, missingNutrients, type Food, type FoodDraft } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Recipe } from '../domain/recipes';
  import type { Language } from '../domain/settings';
  import { resolveBarcode } from '../openFoodFacts/resolve';
  import { searchFoods, searchRecipes } from '../storage/db';
  import { nutrientName, t } from '../i18n/i18n.svelte';
  import BarcodeLookup from './BarcodeLookup.svelte';
  import BarcodeScanner from './BarcodeScanner.svelte';
  import Icon from './Icon.svelte';
  import OpenFoodFactsSearch from './OpenFoodFactsSearch.svelte';
  import RecipeRows from './RecipeRows.svelte';

  let {
    trackedNutrients,
    language,
    offerNewFood,
    onPick,
    onPickRecipe,
    onDraft,
    query = $bindable(''),
    actions,
  }: {
    trackedNutrients: NutrientKey[];
    language: Language;
    offerNewFood: boolean;
    onPick: (food: Food) => void;
    onPickRecipe?: (recipe: Recipe) => void;
    onDraft: (draft: FoodDraft) => void;
    query?: string;
    actions?: Snippet;
  } = $props();

  let scanning = $state(false);
  let scan = $state.raw<{ barcode: string }>();

  const foodHits = $derived.by(() => {
    const currentQuery = query;
    return liveQuery(() => searchFoods(currentQuery));
  });
  // Recipes are searched only for a caller that can take one.
  const recipeHits = $derived.by(() => {
    const currentQuery = query;
    return onPickRecipe && liveQuery(() => searchRecipes(currentQuery));
  });
  const searchLabel = $derived(recipeHits ? t('searchRecipesAndFoods') : t('searchFoods'));

  function lookUp(barcode: string) {
    scanning = false;
    scan = { barcode };
  }

  async function resolve(barcode: string) {
    const resolution = await resolveBarcode(barcode, trackedNutrients, language);
    if (resolution.kind === 'stored') onPick(resolution.food);
    else if (resolution.kind === 'imported') onDraft(resolution.draft);
    else return resolution.kind;
  }

  function createCustomDraft() {
    const draft = customFoodDraft();
    onDraft(draft);
  }

  function pickRecipe(recipe: Recipe) {
    onPickRecipe?.(recipe);
  }
</script>

<div class="search-bar">
  <input type="search" bind:value={query} placeholder={searchLabel} aria-label={searchLabel} />
</div>

{#if scanning}
  <BarcodeScanner onScan={lookUp} onCancel={() => (scanning = false)} />
{:else}
  <p class="icon-buttons">
    <button type="button" onclick={() => (scanning = true)}>
      <Icon name="scan" />
      {t('scanBarcode')}
    </button>
    {#if offerNewFood}
      <button type="button" onclick={createCustomDraft}>
        <Icon name="plus" />
        {t('newFood')}
      </button>
    {/if}
    {@render actions?.()}
  </p>
{/if}

{#key scan}
  {#if scan}
    <BarcodeLookup barcode={scan.barcode} {resolve} {onDraft} />
  {/if}
{/key}

{#if recipeHits}
  {#if $foodHits && $recipeHits}
    {#if $recipeHits.length === 0 && $foodHits.length === 0}
      <p class="empty">{t('noRecipesOrFoodsFound')}</p>
    {/if}
    {#if $recipeHits.length > 0}
      <section aria-labelledby="recipe-hits">
        <h2 id="recipe-hits">{t('recipes')}</h2>
        <RecipeRows recipes={$recipeHits} onPick={pickRecipe} />
      </section>
    {/if}
    {#if $foodHits.length > 0}
      <section aria-labelledby="food-hits">
        <h2 id="food-hits">{t('foods')}</h2>
        {@render foodRows($foodHits)}
      </section>
    {/if}
  {/if}
{:else if $foodHits}
  {#if $foodHits.length === 0}
    <p class="empty">{t('noFoodsFound')}</p>
  {:else}
    {@render foodRows($foodHits)}
  {/if}
{/if}

<OpenFoodFactsSearch {query} {resolve} />

{#snippet foodRows(foods: Food[])}
  <ul class="rows">
    {#each foods as food (food.id)}
      {@const missing = missingNutrients(food, trackedNutrients)}
      <li>
        <button type="button" onclick={() => onPick(food)}>
          <span>
            {food.name}
            {#if missing.length > 0}
              <span class="missing">{t('missingValues')}: {missing.map(nutrientName).join(', ')}</span>
            {/if}
          </span>
          <span class="unit">{food.baseUnit}</span>
        </button>
      </li>
    {/each}
  </ul>
{/snippet}

<style>
  input {
    width: 100%;
  }

  section {
    display: grid;
    gap: var(--space-2);
  }

  h2 {
    margin: 0;
    font-size: var(--text-l);
  }

  .missing {
    display: block;
    font-size: var(--text-s);
    color: var(--warning);
  }

  .unit,
  .empty {
    color: var(--muted);
  }

  .empty {
    text-align: center;
  }
</style>
