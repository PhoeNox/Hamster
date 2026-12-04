<script lang="ts">
  import { untrack } from 'svelte';
  import type { FoodEntry } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import { deleteEntry, saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import EntryFields from './EntryFields.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import { amountOf, baseUnitChoice } from './ServingSelect.svelte';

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

{#snippet deleteButton()}
  <button type="button" onclick={remove}>{t('deleteEntry')}</button>
{/snippet}

<form onsubmit={save}>
  <FullScreenPage
    title={isNew ? t('logFood') : t('editEntry')}
    onCancel={onDone}
    destructive={isNew ? undefined : deleteButton}
  >
    <h2>{initial.portion.name}</h2>

    <EntryFields baseUnit={initial.portion.baseUnit} {servings} bind:quantity bind:choice bind:time />

    {#snippet actions()}
      <button type="submit" class="primary">{t('save')}</button>
    {/snippet}
  </FullScreenPage>
</form>

<style>
  h2 {
    font-size: 1.1rem;
    margin: 0;
  }
</style>
