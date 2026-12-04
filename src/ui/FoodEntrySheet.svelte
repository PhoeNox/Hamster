<script lang="ts">
  import { untrack } from 'svelte';
  import type { FoodEntry } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import { deleteEntry, saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import BottomSheet from './BottomSheet.svelte';
  import EntryFields from './EntryFields.svelte';
  import EntryNutrients from './EntryNutrients.svelte';
  import { amountOf, baseUnitChoice } from './ServingSelect.svelte';

  let {
    entry,
    servings,
    trackedNutrients,
    onClose,
  }: { entry: FoodEntry; servings: Serving[]; trackedNutrients: NutrientKey[]; onClose: () => void } = $props();

  const initial = untrack(() => $state.snapshot(entry));
  let quantity = $state(initial.portion.amount);
  let choice = $state(baseUnitChoice);
  let time = $state(initial.time);
  let sheet: BottomSheet;

  const amount = $derived(amountOf(quantity, servings, choice));
  const portion = $derived({ ...initial.portion, amount });

  async function save(event: SubmitEvent) {
    event.preventDefault();
    const saved: FoodEntry = { ...initial, time, portion };
    await saveEntry(saved);
    sheet.close();
  }

  async function remove() {
    await deleteEntry(initial.id);
    sheet.close();
  }
</script>

<BottomSheet bind:this={sheet} title={initial.portion.name} {onClose}>
  <form onsubmit={save}>
    <EntryFields baseUnit={initial.portion.baseUnit} {servings} bind:quantity bind:choice bind:time />
    <EntryNutrients portions={[portion]} {trackedNutrients} />
    <button type="submit" class="primary">{t('save')}</button>
    <button type="button" class="delete" onclick={remove}>{t('deleteEntry')}</button>
  </form>
</BottomSheet>

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .delete {
    margin-top: var(--space-4);
    border-color: var(--warning);
    background: transparent;
    color: var(--warning);
  }
</style>
