<script lang="ts">
  import { untrack } from 'svelte';
  import { editFoodEntry, portionTotals, type FoodEntry } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import { amountOf, inBaseUnit } from '../domain/units';
  import { deleteEntry, readFood, saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import BottomSheet from './BottomSheet.svelte';
  import EntryFields from './EntryFields.svelte';
  import NutrientList from './NutrientList.svelte';

  let {
    entry,
    trackedNutrients,
    onClose,
  }: { entry: FoodEntry; trackedNutrients: NutrientKey[]; onClose: () => void } = $props();

  const initial = untrack(() => $state.snapshot(entry));
  let input = $state.raw(inBaseUnit(initial.portion.amount));
  let servings = $state.raw<Serving[]>([]);
  let time = $state(initial.time);
  let occasion = $state(initial.occasion);
  let sheet: BottomSheet;

  const amount = $derived(amountOf(input));
  const edited = $derived(amount === undefined ? undefined : editFoodEntry(initial, amount, time, occasion));
  const totals = $derived(edited && portionTotals([edited.portion], trackedNutrients));

  readFood(initial.portion.foodId).then((food) => (servings = food?.servings ?? []));

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!edited) throw new Error('Saved a Food Entry without a valid amount');
    await saveEntry(edited);
    sheet.close();
  }

  async function remove() {
    await deleteEntry(initial.id);
    sheet.close();
  }
</script>

<BottomSheet bind:this={sheet} title={initial.portion.name} {onClose}>
  <form onsubmit={save}>
    <EntryFields baseUnit={initial.portion.baseUnit} {servings} bind:input bind:time bind:occasion />
    {#if totals}
      <NutrientList title={t('nutrients')} {totals} />
    {/if}
    <button type="submit" class="primary" disabled={!edited}>{t('save')}</button>
    <button type="button" class="destructive" onclick={remove}>{t('deleteEntry')}</button>
  </form>
</BottomSheet>

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .destructive {
    margin-top: var(--space-4);
  }
</style>
