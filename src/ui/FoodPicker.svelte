<script lang="ts">
  import type { Food, FoodDraft } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import FoodEditor from './FoodEditor.svelte';
  import FoodFinder from './FoodFinder.svelte';
  import FullScreenPage from './FullScreenPage.svelte';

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

  let draft = $state.raw<FoodDraft>();

  function finishDraft(saved?: Food) {
    if (saved) onPick(saved);
    else draft = undefined;
  }
</script>

{#if draft}
  <FoodEditor food={draft} {trackedNutrients} onDone={finishDraft} />
{:else}
  <FullScreenPage {title} {onCancel}>
    <FoodFinder {trackedNutrients} {language} offerNewFood {onPick} onDraft={(created) => (draft = created)} />
  </FullScreenPage>
{/if}
