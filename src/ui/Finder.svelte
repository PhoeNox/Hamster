<script lang="ts">
  import { liveQuery } from 'dexie';
  import type { Snippet } from 'svelte';
  import { customFoodDraft, missingNutrients, type Food, type FoodDraft } from '../domain/foods';
  import type { Recipe } from '../domain/recipes';
  import { resolveBarcode } from '../openFoodFacts/resolve';
  import { searchFoods, searchRecipes } from '../storage/db';
  import { nutrientName, t } from '../i18n/i18n.svelte';
  import BarcodeLookup from './BarcodeLookup.svelte';
  import BarcodeScanner from './BarcodeScanner.svelte';
  import FoodEditor from './FoodEditor.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import Icon from './Icon.svelte';
  import OpenFoodFactsSearch from './OpenFoodFactsSearch.svelte';
  import RecipeRows from './RecipeRows.svelte';
  import { currentSettings } from './settings.svelte';

  // A picker takes over the screen, offers a new Food and opens a Draft in the Food editor itself;
  // a tab's list hands a Draft to its caller.
  type Picker = { title: string; onCancel: () => void; actions?: Snippet };
  type Mode =
    | { mode: 'foods'; onPick: (food: Food) => void; onDraft: (draft: FoodDraft) => void }
    | { mode: 'recipes'; onPickRecipe: (recipe: Recipe) => void }
    | ({ mode: 'pickFood'; onPick: (food: Food) => void } & Picker)
    | ({ mode: 'pickFoodOrRecipe'; onPick: (food: Food) => void; onPickRecipe: (recipe: Recipe) => void } & Picker);

  let { query = $bindable(''), ...props }: Mode & { query?: string } = $props();

  let scanning = $state(false);
  let scan = $state.raw<{ barcode: string }>();
  let draft = $state.raw<FoodDraft>();

  const settings = $derived(currentSettings());
  const picker = $derived(props.mode === 'pickFood' || props.mode === 'pickFoodOrRecipe' ? props : undefined);
  const findsFoods = $derived(props.mode !== 'recipes');
  const findsRecipes = $derived(props.mode === 'recipes' || props.mode === 'pickFoodOrRecipe');

  const foodHits = $derived.by(() => {
    const currentQuery = query;
    return findsFoods ? liveQuery(() => searchFoods(currentQuery)) : undefined;
  });
  const recipeHits = $derived.by(() => {
    const currentQuery = query;
    return findsRecipes ? liveQuery(() => searchRecipes(currentQuery)) : undefined;
  });
  const searchLabels = {
    foods: 'searchFoods',
    recipes: 'searchRecipes',
    pickFood: 'searchFoods',
    pickFoodOrRecipe: 'searchRecipesAndFoods',
  } as const;
  const searchLabel = $derived(t(searchLabels[props.mode]));

  function pick(food: Food) {
    if (props.mode === 'recipes') throw new Error('Picked a Food in the Finder for Recipes');
    props.onPick(food);
  }

  function pickRecipe(recipe: Recipe) {
    if (props.mode !== 'recipes' && props.mode !== 'pickFoodOrRecipe') throw new Error('Picked a Recipe in a Finder for Foods');
    props.onPickRecipe(recipe);
  }

  function openDraft(created: FoodDraft) {
    if (props.mode === 'foods') props.onDraft(created);
    else draft = created;
  }

  function finishDraft(saved?: Food) {
    if (saved) pick(saved);
    else draft = undefined;
  }

  async function resolve(barcode: string) {
    const { trackedNutrients, language } = settings;
    const resolution = await resolveBarcode(barcode, trackedNutrients, language);
    if (resolution.kind === 'stored') pick(resolution.food);
    else if (resolution.kind === 'imported') openDraft(resolution.draft);
    else return resolution.kind;
  }

  function lookUp(barcode: string) {
    scanning = false;
    scan = { barcode };
  }

  function createCustomDraft() {
    const created = customFoodDraft();
    openDraft(created);
  }
</script>

{#if draft}
  <FoodEditor food={draft} trackedNutrients={settings.trackedNutrients} onDone={finishDraft} />
{:else if picker}
  <FullScreenPage title={picker.title} onCancel={picker.onCancel}>
    {@render finder()}
  </FullScreenPage>
{:else}
  {@render finder()}
{/if}

{#snippet finder()}
  <div class="search-bar">
    <input type="search" bind:value={query} placeholder={searchLabel} aria-label={searchLabel} />
  </div>

  {#if findsFoods}
    {#if scanning}
      <BarcodeScanner onScan={lookUp} onCancel={() => (scanning = false)} />
    {:else}
      <p class="icon-buttons">
        <button type="button" onclick={() => (scanning = true)}>
          <Icon name="scan" />
          {t('scanBarcode')}
        </button>
        {#if picker}
          <button type="button" onclick={createCustomDraft}>
            <Icon name="plus" />
            {t('newFood')}
          </button>
          {@render picker.actions?.()}
        {/if}
      </p>
    {/if}

    {#key scan}
      {#if scan}
        <BarcodeLookup barcode={scan.barcode} {resolve} onDraft={openDraft} />
      {/if}
    {/key}
  {/if}

  {#if findsFoods && findsRecipes}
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
  {:else if $recipeHits}
    {#if $recipeHits.length === 0}
      <p class="empty">{t('noRecipesFound')}</p>
    {:else}
      <RecipeRows recipes={$recipeHits} onPick={pickRecipe} />
    {/if}
  {:else if $foodHits}
    {#if $foodHits.length === 0}
      <p class="empty">{t('noFoodsFound')}</p>
    {:else}
      {@render foodRows($foodHits)}
    {/if}
  {/if}

  {#if findsFoods}
    <OpenFoodFactsSearch {query} {resolve} />
  {/if}
{/snippet}

{#snippet foodRows(foods: Food[])}
  <ul class="rows">
    {#each foods as food (food.id)}
      {@const missing = missingNutrients(food, settings.trackedNutrients)}
      <li>
        <button type="button" onclick={() => pick(food)}>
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
