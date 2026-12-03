<script lang="ts">
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
  import FoodEditor from './FoodEditor.svelte';
  import FoodFinder from './FoodFinder.svelte';

  let {
    title,
    trackedNutrients,
    language,
    onPick,
    onCancel,
  }: {
    title: string;
    trackedNutrients: NutrientKey[];
    language: Language;
    onPick: (food: Food) => void;
    onCancel: () => void;
  } = $props();

  let draft = $state.raw<Food>();

  function finishDraft(saved?: Food) {
    if (saved) onPick(saved);
    else draft = undefined;
  }
</script>

{#if draft}
  <FoodEditor food={draft} {trackedNutrients} onDone={finishDraft} />
{:else}
  <header>
    <h1>{title}</h1>
    <button type="button" onclick={onCancel}>{t('cancel')}</button>
  </header>
  <main>
    <FoodFinder {trackedNutrients} {language} {onPick} onDraft={(created) => (draft = created)} />
  </main>
{/if}
