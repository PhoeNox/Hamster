<script lang="ts">
  import { untrack } from 'svelte';
  import type { Occasion } from '../domain/diary';
  import type { Recipe } from '../domain/recipes';
  import { positiveQuantity } from '../domain/units';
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

  let quantity = $state<number | null>(1);
  let time = $state(untrack(() => nowOn(day)));
  let occasion = $state(untrack(() => initialOccasion));

  const servingsEaten = $derived(positiveQuantity(quantity));

  async function log(event: SubmitEvent) {
    event.preventDefault();
    if (servingsEaten === undefined) throw new Error('Logged a Recipe without a positive number of Servings');
    await logRecipeAsMeal(recipe.id, servingsEaten, time, occasion);
    onDone();
  }
</script>

<form onsubmit={log}>
  <FullScreenPage title={recipe.name} {onCancel}>
    <label>
      {t('servingsEaten')}
      <input type="number" inputmode="decimal" min="0" step="any" bind:value={quantity} required />
    </label>

    <label>
      {t('time')}
      <input type="datetime-local" bind:value={time} required />
    </label>

    <OccasionSelect bind:occasion />

    {#snippet actions()}
      <button type="submit" class="primary" disabled={servingsEaten === undefined}>{t('save')}</button>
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
