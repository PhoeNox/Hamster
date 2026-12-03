<script lang="ts">
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
  import FoodEditor from './FoodEditor.svelte';
  import FoodSearch from './FoodSearch.svelte';
  import OpenFoodFactsSearch from './OpenFoodFactsSearch.svelte';

  let {
    trackedNutrients,
    language,
    onBack,
  }: { trackedNutrients: NutrientKey[]; language: Language; onBack: () => void } = $props();

  let editing = $state.raw<Food>();
  let query = $state('');

  function newFood() {
    const id = crypto.randomUUID();
    editing = { id, name: '', baseUnit: 'g', per100: {}, servings: [], source: 'custom' };
  }

  function importFood(draft: Omit<Food, 'id'>) {
    const id = crypto.randomUUID();
    editing = { id, ...draft };
  }
</script>

{#if editing}
  <FoodEditor food={editing} {trackedNutrients} onDone={() => (editing = undefined)} />
{:else}
  <header>
    <h1>{t('foods')}</h1>
    <button type="button" onclick={onBack}>{t('back')}</button>
  </header>

  <main>
    <p><button type="button" onclick={newFood}>{t('newFood')}</button></p>
    <FoodSearch bind:query {trackedNutrients} onPick={(food) => (editing = food)} />
    <OpenFoodFactsSearch {query} {language} {trackedNutrients} onImport={importFood} />
  </main>
{/if}
