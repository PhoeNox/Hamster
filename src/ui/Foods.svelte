<script lang="ts">
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
  import FoodEditor from './FoodEditor.svelte';
  import FoodFinder from './FoodFinder.svelte';

  let {
    trackedNutrients,
    language,
    onBack,
  }: { trackedNutrients: NutrientKey[]; language: Language; onBack: () => void } = $props();

  let editing = $state.raw<Food>();
</script>

{#if editing}
  <FoodEditor food={editing} {trackedNutrients} onDone={() => (editing = undefined)} />
{:else}
  <header>
    <h1>{t('foods')}</h1>
    <button type="button" onclick={onBack}>{t('back')}</button>
  </header>

  <main>
    <FoodFinder {trackedNutrients} {language} onPick={(food) => (editing = food)} onDraft={(draft) => (editing = draft)} />
  </main>
{/if}
