<script lang="ts">
  import { untrack } from 'svelte';
  import { knownValues, rescaleValues, type BaseUnit, type EnteredValues, type Food, type FoodDraft, type Serving } from '../domain/foods';
  import { nutrientCatalog, type NutrientKey } from '../domain/nutrients';
  import type { Recipe } from '../domain/recipes';
  import { deleteFood, saveFood } from '../storage/db';
  import { formatNumber, nutrientName, t } from '../i18n/i18n.svelte';
  import DeleteBlocked from './DeleteBlocked.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import Icon from './Icon.svelte';

  let { food, trackedNutrients, onDone }: { food: Food | FoodDraft; trackedNutrients: NutrientKey[]; onDone: (saved?: Food) => void } =
    $props();

  const baseUnits: BaseUnit[] = ['g', 'ml'];
  const per100Amount = 100;

  const initial = untrack(() => $state.snapshot(food));
  let name = $state(initial.name);
  let baseUnit = $state(initial.baseUnit);
  let entered = $state<EnteredValues>(initial.per100);
  let servings = $state<Serving[]>(initial.servings);
  let reference = $state<Serving | null>(null);
  const offeredReferences = $derived(servings.filter((serving) => serving === reference || serving.amount > 0));
  let barcode = $state(initial.barcode ?? '');
  const formValues = $derived(JSON.stringify([name, baseUnit, entered, servings, barcode]));
  const pristineFormValues = untrack(() => formValues);
  let blockedBy = $state.raw<Recipe[]>([]);

  function addServing() {
    servings.push({ name: '', amount: 100 });
  }

  function removeServing(index: number) {
    if (servings[index] === reference) switchReference(null);
    servings.splice(index, 1);
  }

  function referenceAmount(serving: Serving | null): number {
    return serving === null ? per100Amount : serving.amount;
  }

  function switchReference(next: Serving | null) {
    const from = referenceAmount(reference);
    const to = referenceAmount(next);
    const shown = $state.snapshot(entered);
    if (from > 0) entered = rescaleValues(shown, from, to);
    reference = next;
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    const enteredSnapshot = $state.snapshot(entered);
    const enteredPer100 = reference ? rescaleValues(enteredSnapshot, reference.amount, per100Amount) : enteredSnapshot;
    const per100 = knownValues(enteredPer100);
    const savedServings = $state.snapshot(servings);
    const savedBarcode = barcode.trim() || undefined;
    const edited = { ...initial, name: name.trim(), baseUnit, per100, servings: savedServings, barcode: savedBarcode };
    const saved = await saveFood(edited);
    onDone(saved);
  }

  async function remove() {
    if (!('id' in initial)) throw new Error('Deleted a Food that was never saved');
    const result = await deleteFood(initial.id);
    blockedBy = result.blockedBy;
    if (blockedBy.length === 0) onDone();
  }
</script>

{#snippet deleteButton()}
  <button type="button" class="destructive" onclick={remove}>{t('deleteFood')}</button>
  <DeleteBlocked {blockedBy} />
{/snippet}

<form onsubmit={save}>
  <FullScreenPage
    title={initial.name || t('newFood')}
    onCancel={() => onDone()}
    dirty={formValues !== pristineFormValues}
    destructive={'id' in initial ? deleteButton : undefined}
  >
    <label>
      {t('name')}
      <input bind:value={name} required />
    </label>

    <label>
      {t('baseUnit')}
      <select bind:value={baseUnit}>
        {#each baseUnits as unit (unit)}
          <option value={unit}>{unit}</option>
        {/each}
      </select>
    </label>

    <fieldset class="card">
      <legend>{t('servings')}</legend>
      {#each servings as serving, index (serving)}
        <div class="serving">
          <input bind:value={serving.name} required placeholder={t('servingName')} aria-label={t('servingName')} />
          <input
            type="number"
            inputmode="decimal"
            min="0.01"
            step="any"
            bind:value={serving.amount}
            required
            aria-label={t('amount')}
          />
          <span>{baseUnit}</span>
          <button type="button" class="remove" aria-label={t('removeServing')} onclick={() => removeServing(index)}>
            <Icon name="trash" />
          </button>
        </div>
      {/each}
      <button type="button" onclick={addServing}>{t('addServing')}</button>
    </fieldset>

    <fieldset class="card values">
      <legend>{t('nutrients')}</legend>
      <label>
        {t('valuesPer')}
        <select bind:value={() => reference, switchReference}>
          <option value={null}>{per100Amount} {baseUnit}</option>
          {#each offeredReferences as serving (serving)}
            <option value={serving}>{serving.name} ({formatNumber(serving.amount)} {baseUnit})</option>
          {/each}
        </select>
      </label>
      {#each trackedNutrients as key (key)}
        <label>
          {nutrientName(key)} ({nutrientCatalog[key].unit})
          <input
            type="number"
            inputmode="decimal"
            min="0"
            step="any"
            bind:value={entered[key]}
            placeholder={t('unknownValue')}
          />
        </label>
      {/each}
    </fieldset>

    <label>
      {t('barcode')}
      <input bind:value={barcode} inputmode="numeric" />
    </label>

    {#snippet actions()}
      <button type="submit" class="primary">{t('save')}</button>
    {/snippet}
  </FullScreenPage>
</form>

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }

  label input[type='number'] {
    width: 7rem;
  }

  .values label:has(input:placeholder-shown) {
    color: var(--warning);
  }

  .values input:placeholder-shown {
    border-color: var(--warning);
    border-style: dashed;
  }

  .serving {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 6rem auto auto;
    align-items: center;
    gap: var(--space-2);
  }

  .serving input {
    min-width: 0;
  }
</style>
