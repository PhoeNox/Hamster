<script lang="ts">
  import { untrack } from 'svelte';
  import type { Occasion } from '../domain/diary';
  import type { Recipe } from '../domain/recipes';
  import { logRecipeAsMeal } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import { nowOn } from './clock.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import OccasionSelect from './OccasionSelect.svelte';

  let {
    recipe,
    day,
    occasion: initialOccasion,
    onCancel,
    onDone,
  }: { recipe: Recipe; day: string; occasion: Occasion; onCancel: () => void; onDone: () => void } = $props();

  let servingsEaten = $state(1);
  let time = $state(untrack(() => nowOn(day)));
  let occasion = $state(untrack(() => initialOccasion));

  async function log(event: SubmitEvent) {
    event.preventDefault();
    await logRecipeAsMeal(recipe.id, servingsEaten, time, occasion);
    onDone();
  }
</script>

<form onsubmit={log}>
  <FullScreenPage title={recipe.name} {onCancel}>
    <label>
      {t('servingsEaten')}
      <input type="number" inputmode="decimal" min="0" step="any" bind:value={servingsEaten} required />
    </label>

    <label>
      {t('time')}
      <input type="datetime-local" bind:value={time} required />
    </label>

    <OccasionSelect bind:occasion />

    {#snippet actions()}
      <button type="submit" class="primary">{t('save')}</button>
    {/snippet}
  </FullScreenPage>
</form>

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }

  label input[type='number'] {
    width: 7rem;
  }
</style>
