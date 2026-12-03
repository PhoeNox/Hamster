<script lang="ts">
  import { untrack } from 'svelte';
  import type { FoodEntry } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import { deleteEntry, saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import ServingSelect, { amountOf, baseUnitChoice } from './ServingSelect.svelte';

  let { entry, servings, isNew, onDone }: { entry: FoodEntry; servings: Serving[]; isNew: boolean; onDone: () => void } =
    $props();

  const initial = untrack(() => $state.snapshot(entry));
  let quantity = $state(initial.portion.amount);
  let choice = $state(baseUnitChoice);
  let time = $state(initial.time);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    const amount = amountOf(quantity, servings, choice);
    const portion = { ...initial.portion, amount };
    const saved: FoodEntry = { ...initial, time, portion };
    await saveEntry(saved);
    onDone();
  }

  async function remove() {
    await deleteEntry(initial.id);
    onDone();
  }
</script>

<form onsubmit={save}>
  <header>
    <h1>{isNew ? t('logFood') : t('editEntry')}</h1>
    <button type="button" onclick={onDone}>{t('cancel')}</button>
  </header>

  <main>
    <h2>{initial.portion.name}</h2>

    <div class="amount">
      <input type="number" min="0" step="any" bind:value={quantity} required aria-label={t('amount')} />
      <ServingSelect baseUnit={initial.portion.baseUnit} {servings} bind:choice />
    </div>

    <label>
      {t('time')}
      <input type="datetime-local" bind:value={time} required />
    </label>

    <button type="submit">{t('save')}</button>
    {#if !isNew}
      <button type="button" onclick={remove}>{t('deleteEntry')}</button>
    {/if}
  </main>
</form>

<style>
  main {
    display: grid;
    gap: 1rem;
  }

  h2 {
    font-size: 1.1rem;
    margin: 0;
  }

  .amount {
    display: grid;
    grid-template-columns: 7rem 1fr;
    gap: 0.5rem;
  }

  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }
</style>
