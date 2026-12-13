<script lang="ts">
  import { untrack } from 'svelte';
  import { editFoodEntry, portionTotals, type FoodEntry, type FoodEntryDraft } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import { amountOf, inBaseUnit } from '../domain/units';
  import { deleteEntry, readFood, saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import EntryFields from './EntryFields.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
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
  const formValues = $derived(JSON.stringify(edited));
  const pristineFormValues = untrack(() => formValues);

  readFood(initial.portion.foodId).then((food) => (servings = food?.servings ?? []));

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!edited) throw new Error('Saved a Food Entry without a valid amount');
    await saveEntry(edited);
    onDone();
  }

  const remove =
    'id' in initial
      ? async () => {
          await deleteEntry(initial.id);
          onDone();
        }
      : undefined;
</script>

{#snippet deleteButton()}
  <button type="button" class="destructive" onclick={remove}>{t('deleteEntry')}</button>
{/snippet}

<form onsubmit={save}>
  <FullScreenPage
    title={initial.portion.name}
    {onCancel}
    dirty={formValues !== pristineFormValues}
    destructive={remove ? deleteButton : undefined}
  >
    <EntryFields baseUnit={initial.portion.baseUnit} {servings} bind:input bind:time bind:occasion />

    {#if totals}
      <NutrientList title={t('nutrients')} {totals} />
    {/if}

    {#snippet actions()}
      <button type="submit" class="primary" disabled={!edited}>{t('save')}</button>
    {/snippet}
  </FullScreenPage>
</form>
