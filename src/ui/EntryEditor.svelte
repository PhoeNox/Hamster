<script lang="ts">
  import { untrack } from 'svelte';
  import { portionTotals, type FoodEntry, type FoodEntryDraft } from '../domain/diary';
  import { foodEntryFromForm } from '../domain/foodEntryForm';
  import type { Serving } from '../domain/foods';
  import { inBaseUnit } from '../domain/units';
  import { deleteEntry, readFood, saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import AmountField from './AmountField.svelte';
  import DeleteAction from './DeleteAction.svelte';
  import EntryFields from './EntryFields.svelte';
  import { editorSession } from './editorSession.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import NutrientList from './NutrientList.svelte';
  import { currentSettings } from './settings.svelte';

  let { entry, onCancel, onDone }: { entry: FoodEntry | FoodEntryDraft; onCancel: () => void; onDone: () => void } = $props();

  const trackedNutrients = $derived(currentSettings().trackedNutrients);

  const initial = untrack(() => $state.snapshot(entry));
  let input = $state.raw(inBaseUnit(initial.portion.amount));
  let servings = $state.raw<Serving[]>([]);
  let time = $state(initial.time);
  let occasion = $state(initial.occasion);

  const edited = $derived(foodEntryFromForm(initial, { input, time, occasion }));
  const totals = $derived(edited && portionTotals([edited.portion], trackedNutrients));
  const session = editorSession(initial, {
    draft: () => edited,
    save: saveEntry,
    delete: deleteEntry,
    onDone: () => onDone(),
  });

  readFood(initial.portion.foodId).then((food) => (servings = food?.servings ?? []));
</script>

{#snippet deleteAction()}
  <DeleteAction label={t('deleteEntry')} {session} />
{/snippet}

<form onsubmit={session.save}>
  <FullScreenPage
    title={initial.portion.name}
    {onCancel}
    dirty={session.dirty}
    destructive={session.saved ? deleteAction : undefined}
  >
    <EntryFields bind:time bind:occasion>
      {#snippet amount()}
        <div class="amount">
          <AmountField units={{ kind: 'food', baseUnit: initial.portion.baseUnit, servings }} bind:input />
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
