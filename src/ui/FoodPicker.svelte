<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Food, FoodDraft } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Recipe } from '../domain/recipes';
  import type { Language } from '../domain/settings';
  import FoodEditor from './FoodEditor.svelte';
  import FoodFinder from './FoodFinder.svelte';
  import FullScreenPage from './FullScreenPage.svelte';

  let {
    title,
    trackedNutrients,
    language,
    onPick,
    onPickRecipe,
    onCancel,
    query = $bindable(''),
    actions,
  }: {
    title: string;
    trackedNutrients: NutrientKey[];
    language: Language;
    onPick: (food: Food) => void;
    onPickRecipe?: (recipe: Recipe) => void;
    onCancel: () => void;
    query?: string;
    actions?: Snippet;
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
    <FoodFinder
      {trackedNutrients}
      {language}
      offerNewFood
      {onPick}
      {onPickRecipe}
      onDraft={(created) => (draft = created)}
      bind:query
      {actions}
    />
  </FullScreenPage>
{/if}
