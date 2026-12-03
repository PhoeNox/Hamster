<script lang="ts">
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import { t } from '../i18n/i18n.svelte';
  import FoodEditor from './FoodEditor.svelte';
  import FoodSearch from './FoodSearch.svelte';

  let { trackedNutrients, onBack }: { trackedNutrients: NutrientKey[]; onBack: () => void } = $props();

  let editing = $state.raw<Food>();

  function newFood() {
    const id = crypto.randomUUID();
    editing = { id, name: '', baseUnit: 'g', per100: {}, servings: [], source: 'custom' };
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
    <FoodSearch onPick={(food) => (editing = food)} />
  </main>
{/if}
