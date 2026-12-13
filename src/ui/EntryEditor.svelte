<script lang="ts">
  import { portionTotals, type FoodEntry, type FoodEntryDraft } from '../domain/diary';
  import { foodEntryFromForm } from '../domain/foodEntryForm';
  import { foodUnits, inBaseUnit } from '../domain/units';
  import { deleteEntry, saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import AmountField from './AmountField.svelte';
  import { liveCatalog } from './catalog.svelte';
  import EntryFields from './EntryFields.svelte';
  import { editorSession, type EditorSession } from './editorSession.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import NutrientList from './NutrientList.svelte';
  import { currentSettings } from './settings.svelte';

  let { entry, onCancel, onDone }: { entry: FoodEntry | FoodEntryDraft; onCancel: () => void; onDone: () => void } = $props();

  const trackedNutrients = $derived(currentSettings().trackedNutrients);

  const session: EditorSession<FoodEntry | FoodEntryDraft> = editorSession(() => entry, {
    draft: () => edited,
    save: saveEntry,
    delete: deleteEntry,
    onDone: () => onDone(),
    onDeleted: () => onDone(),
  });
  const { initial } = session;
  let input = $state.raw(inBaseUnit(initial.portion.amount));
  const catalog = liveCatalog();
  let time = $state(initial.time);
  let occasion = $state(initial.occasion);

  const edited = $derived(foodEntryFromForm(initial, { input, time, occasion }));
  const totals = $derived(edited && portionTotals([edited.portion], trackedNutrients));
  const servings = $derived(catalog.servingsOf(initial.portion.foodId));
  const units = $derived(foodUnits(initial.portion.baseUnit, servings));
</script>

<form onsubmit={session.save}>
  <FullScreenPage title={initial.portion.name} {onCancel} {session} deleteLabel={t('deleteEntry')}>
    <EntryFields bind:time bind:occasion>
      {#snippet amount()}
        <div class="amount">
          <AmountField {units} bind:input />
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
