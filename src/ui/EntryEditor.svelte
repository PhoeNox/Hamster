<script lang="ts">
  import { untrack } from 'svelte';
  import { editFoodEntry, portionTotals, type FoodEntry, type FoodEntryDraft } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import { amountOf, inBaseUnit } from '../domain/units';
  import { deleteEntry, readFood, saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import AmountField from './AmountField.svelte';
  import DeleteAction from './DeleteAction.svelte';
  import EntryFields from './EntryFields.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import { trackDirty } from './dirty.svelte';
  import NutrientList from './NutrientList.svelte';

  let {
    entry,
    trackedNutrients,
    onCancel,
    onDone,
  }: { entry: FoodEntry | FoodEntryDraft; trackedNutrients: NutrientKey[]; onCancel: () => void; onDone: () => void } = $props();

  const initial = untrack(() => $state.snapshot(entry));
  let input = $state.raw(inBaseUnit(initial.portion.amount));
  let servings = $state.raw<Serving[]>([]);
  let time = $state(initial.time);
  let occasion = $state(initial.occasion);

  const amount = $derived(amountOf(input));
  const edited = $derived(amount === undefined ? undefined : editFoodEntry(initial, amount, time, occasion));
  const totals = $derived(edited && portionTotals([edited.portion], trackedNutrients));
  const changes = trackDirty(() => edited);

  readFood(initial.portion.foodId).then((food) => (servings = food?.servings ?? []));

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!edited) throw new Error('Saved a Food Entry without a valid amount');
    await saveEntry(edited);
    onDone();
  }

  async function remove() {
    if (!('id' in initial)) throw new Error('Deleted a Food Entry that was never saved');
    await deleteEntry(initial.id);
    onDone();
  }
</script>

{#snippet deleteAction()}
  <DeleteAction label={t('deleteEntry')} onDelete={remove} />
{/snippet}

<form onsubmit={save}>
  <FullScreenPage
    title={initial.portion.name}
    {onCancel}
    dirty={changes.dirty}
    destructive={'id' in initial ? deleteAction : undefined}
  >
    <EntryFields bind:time bind:occasion>
      {#snippet amount()}
        <div class="amount">
          <AmountField baseUnit={initial.portion.baseUnit} {servings} bind:input />
        </div>
      {/snippet}
    </EntryFields>

    {#if totals}
      <NutrientList title={t('nutrients')} {totals} />
    {/if}

    {#snippet actions()}
      <button type="submit" class="primary" disabled={!edited}>{t('save')}</button>
    {/snippet}
  </FullScreenPage>
</form>

<style>
  .amount {
    display: grid;
    grid-template-columns: 7rem 1fr;
    gap: var(--space-2);
  }
</style>
