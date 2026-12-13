<script lang="ts">
  import { customFoodDraft, type Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
  import Fab from './Fab.svelte';
  import FoodEditor from './FoodEditor.svelte';
  import FoodFinder from './FoodFinder.svelte';

  let { trackedNutrients, language }: { trackedNutrients: NutrientKey[]; language: Language } = $props();

  let editing = $state.raw<Food>();

  function newFood() {
    const id = crypto.randomUUID();
    editing = customFoodDraft(id);
  }
</script>

{#if editing}
  <FoodEditor food={editing} {trackedNutrients} onDone={() => (editing = undefined)} />
{:else}
  <header>
    <h1>{t('foods')}</h1>
  </header>

  <main class="list-page">
    <FoodFinder
      {trackedNutrients}
      {language}
      offerNewFood={false}
      onPick={(food) => (editing = food)}
      onDraft={(draft) => (editing = draft)}
    />
  </main>

  <Fab label={t('newFood')} onclick={newFood} />
{/if}
