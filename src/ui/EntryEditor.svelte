<script lang="ts">
  import { untrack } from 'svelte';
  import { editFoodEntry, type FoodEntry } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import { amountOf, inBaseUnit } from '../domain/units';
  import { saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import EntryFields from './EntryFields.svelte';
  import FullScreenPage from './FullScreenPage.svelte';

  let { entry, servings, onDone }: { entry: FoodEntry; servings: Serving[]; onDone: () => void } = $props();

  const initial = untrack(() => $state.snapshot(entry));
  let input = $state.raw(inBaseUnit(initial.portion.amount));
  let time = $state(initial.time);
  let occasion = $state(initial.occasion);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    const amount = amountOf(input);
    const saved = editFoodEntry(initial, amount, time, occasion);
    await saveEntry(saved);
    onDone();
  }
</script>

<form onsubmit={save}>
  <FullScreenPage title={t('logFood')} onCancel={onDone}>
    <h2>{initial.portion.name}</h2>

    <EntryFields baseUnit={initial.portion.baseUnit} {servings} bind:input bind:time bind:occasion />

    {#snippet actions()}
      <button type="submit" class="primary">{t('save')}</button>
    {/snippet}
  </FullScreenPage>
</form>

<style>
  h2 {
    font-size: var(--text-l);
    margin: 0;
  }
</style>
