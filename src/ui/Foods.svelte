<script lang="ts">
  import { customFoodDraft, type Food, type FoodDraft } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import { t } from '../i18n/i18n.svelte';
  import Fab from './Fab.svelte';
  import FoodEditor from './FoodEditor.svelte';
  import Finder from './Finder.svelte';

  let { trackedNutrients }: { trackedNutrients: NutrientKey[] } = $props();

  let editing = $state.raw<Food | FoodDraft>();

  function newFood() {
    editing = customFoodDraft();
  }
</script>

{#if editing}
  <FoodEditor food={editing} {trackedNutrients} onDone={() => (editing = undefined)} />
{:else}
  <header>
    <h1>{t('foods')}</h1>
  </header>

  <main class="list-page">
    <Finder mode="foods" onPick={(food) => (editing = food)} onDraft={(draft) => (editing = draft)} />
  </main>

  <Fab label={t('newFood')} onclick={newFood} />
{/if}
