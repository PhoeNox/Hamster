<script lang="ts">
  import { untrack } from 'svelte';
  import { logFood, type Occasion } from '../domain/diary';
  import type { Food } from '../domain/foods';
  import { amountOf, initialInput } from '../domain/units';
  import { saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import EntryFields from './EntryFields.svelte';
  import FullScreenPage from './FullScreenPage.svelte';

  let {
    food,
    time: initialTime,
    occasion: initialOccasion,
    onDone,
  }: { food: Food; time: string; occasion: Occasion; onDone: () => void } = $props();

  let input = $state.raw(initialInput());
  let time = $state(untrack(() => initialTime));
  let occasion = $state(untrack(() => initialOccasion));
  const amount = $derived(amountOf(input));

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (amount === undefined) throw new Error('Saved a Food Entry without a valid amount');
    const id = crypto.randomUUID();
    const entry = logFood(id, food, amount, time, occasion);
    await saveEntry(entry);
    onDone();
  }
</script>

<form onsubmit={save}>
  <FullScreenPage title={t('logFood')} onCancel={onDone}>
    <h2>{food.name}</h2>

    <EntryFields baseUnit={food.baseUnit} servings={food.servings} bind:input bind:time bind:occasion />

    {#snippet actions()}
      <button type="submit" class="primary" disabled={amount === undefined}>{t('save')}</button>
    {/snippet}
  </FullScreenPage>
</form>

<style>
  h2 {
    font-size: var(--text-l);
    margin: 0;
  }
</style>
