<script lang="ts">
  import { untrack } from 'svelte';
  import type { BaseUnit, Food, FoodDraft, Serving } from '../domain/foods';
  import { foodForm, foodFromForm, per100Amount, switchReference } from '../domain/foodForm';
  import { nutrientCatalog, type NutrientKey } from '../domain/nutrients';
  import type { Recipe } from '../domain/recipes';
  import { deleteFood, saveFood } from '../storage/db';
  import { formatNumber, nutrientName, t } from '../i18n/i18n.svelte';
  import DeleteAction from './DeleteAction.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import { trackDirty } from './dirty.svelte';
  import Icon from './Icon.svelte';

  let { food, trackedNutrients, onDone }: { food: Food | FoodDraft; trackedNutrients: NutrientKey[]; onDone: (saved?: Food) => void } =
    $props();

  const baseUnits: BaseUnit[] = ['g', 'ml'];

  const initial = untrack(() => $state.snapshot(food));
  let form = $state(foodForm(initial));
  const offeredReferences = $derived(form.servings.filter((serving) => serving === form.reference || serving.amount > 0));
  const changes = trackDirty(() => [form.name, form.baseUnit, form.entered, form.servings, form.barcode]);

  function addServing() {
    form.servings.push({ name: '', amount: 100 });
  }

  function removeServing(index: number) {
    if (form.servings[index] === form.reference) changeReference(null);
    form.servings.splice(index, 1);
  }

  function changeReference(next: Serving | null) {
    form = switchReference(form, next);
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    const edited = foodFromForm(initial, $state.snapshot(form));
    const saved = await saveFood(edited);
    onDone(saved);
  }

  async function remove(): Promise<Recipe[]> {
    if (!('id' in initial)) throw new Error('Deleted a Food that was never saved');
    const { blockedBy } = await deleteFood(initial.id);
    if (blockedBy.length === 0) onDone();
    return blockedBy;
  }
</script>

{#snippet deleteAction()}
  <DeleteAction label={t('deleteFood')} onDelete={remove} />
{/snippet}

<form onsubmit={save}>
  <FullScreenPage
    title={initial.name || t('newFood')}
    onCancel={() => onDone()}
    dirty={changes.dirty}
    destructive={'id' in initial ? deleteAction : undefined}
  >
    <label>
      {t('name')}
      <input bind:value={form.name} required />
    </label>

    <label>
      {t('baseUnit')}
      <select bind:value={form.baseUnit}>
        {#each baseUnits as unit (unit)}
          <option value={unit}>{unit}</option>
        {/each}
      </select>
    </label>

    <fieldset class="card">
      <legend>{t('servings')}</legend>
      {#each form.servings as serving, index (serving)}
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
          <span>{form.baseUnit}</span>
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
        <select bind:value={() => form.reference, changeReference}>
          <option value={null}>{per100Amount} {form.baseUnit}</option>
          {#each offeredReferences as serving (serving)}
            <option value={serving}>{serving.name} ({formatNumber(serving.amount)} {form.baseUnit})</option>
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
            bind:value={form.entered[key]}
            placeholder={t('unknownValue')}
          />
        </label>
      {/each}
    </fieldset>

    <label>
      {t('barcode')}
      <input bind:value={form.barcode} inputmode="numeric" />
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
