<script lang="ts">
  import { untrack } from 'svelte';
  import type { FoodEntry } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import { saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import EntryFields from './EntryFields.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import { amountOf, baseUnitChoice } from './ServingSelect.svelte';

  let { entry, servings, onDone }: { entry: FoodEntry; servings: Serving[]; onDone: () => void } = $props();

  const initial = untrack(() => $state.snapshot(entry));
  let quantity = $state(initial.portion.amount);
  let choice = $state(baseUnitChoice);
  let time = $state(initial.time);
  let occasion = $state(initial.occasion);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    const amount = amountOf(quantity, servings, choice);
    const portion = { ...initial.portion, amount };
    const saved: FoodEntry = { ...initial, time, occasion, portion };
    await saveEntry(saved);
    onDone();
  }
</script>

<form onsubmit={save}>
  <FullScreenPage title={t('logFood')} onCancel={onDone}>
    <h2>{initial.portion.name}</h2>

    <EntryFields baseUnit={initial.portion.baseUnit} {servings} bind:quantity bind:choice bind:time bind:occasion />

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
