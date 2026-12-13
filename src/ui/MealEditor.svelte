<script lang="ts">
  import { liveQuery } from 'dexie';
  import { untrack } from 'svelte';
  import { portionOf, portionTotals, type Meal, type MealDraft, type Portion } from '../domain/diary';
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { amountOf, inBaseUnit, type AmountInput } from '../domain/units';
  import { deleteEntry, foodsById, saveEntry, saveMealAsRecipe } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import AmountList from './AmountList.svelte';
  import NutrientList from './NutrientList.svelte';
  import FoodPicker from './FoodPicker.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import OccasionSelect from './OccasionSelect.svelte';

  type PortionRow = { portion: Portion; input: AmountInput };

  let {
    meal,
    trackedNutrients,
    language,
    onCancel,
    onDone,
  }: {
    meal: Meal | MealDraft;
    trackedNutrients: NutrientKey[];
    language: Language;
    onCancel: () => void;
    onDone: () => void;
  } = $props();

  const initial = untrack(() => $state.snapshot(meal));
  let name = $state(initial.name);
  let time = $state(initial.time);
  let occasion = $state(initial.occasion);
  let rows = $state<PortionRow[]>(initial.portions.map(rowOf));

  let adding = $state(false);
  let pickedFood = $state.raw<Food>();
  let form = $state<HTMLFormElement>();
  let savedAsRecipe = $state(false);
  let deletedFoods = $state.raw<string[]>([]);

  const foods = liveQuery(() => foodsById());

  const portions = $derived(rows.map(portionOfRow));
  const draft = $derived.by((): Meal | MealDraft | undefined => {
    if (!portions.every((portion): portion is Portion => portion !== undefined)) return undefined;
    return { ...initial, name: name.trim(), time, occasion, portions };
  });
  const formValues = $derived(JSON.stringify(draft));
  const pristineFormValues = untrack(() => formValues);

  function rowOf(portion: Portion): PortionRow {
    const input = inBaseUnit(portion.amount);
    return { portion, input };
  }

  function portionOfRow(row: PortionRow): Portion | undefined {
    const amount = amountOf(row.input);
    if (amount === undefined) return undefined;
    const portion = $state.snapshot(row.portion);
    return { ...portion, amount };
  }

  function viewOf(row: PortionRow) {
    const food = $foods?.get(row.portion.foodId);
    const servings = food?.servings ?? [];
    return { name: row.portion.name, baseUnit: row.portion.baseUnit, servings };
  }

  function pickFood(food: Food) {
    pickedFood = food;
    adding = false;
  }

  function addFood(food: Food, amount: number) {
    const portion = portionOf(food, amount);
    const row = rowOf(portion);
    rows.push(row);
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!draft) throw new Error('Saved a Meal with an invalid amount');
    await saveEntry(draft);
    onDone();
  }

  async function saveAsRecipe() {
    if (!form) throw new Error('Save as Recipe ran before the Meal form was mounted');
    if (!form.reportValidity()) return;
    if (!draft) throw new Error('Saved a Meal with an invalid amount as a Recipe');
    const result = await saveMealAsRecipe(draft);
    deletedFoods = result.deletedFoods;
    savedAsRecipe = deletedFoods.length === 0;
  }

  async function remove() {
    if (!('id' in initial)) throw new Error('Deleted a Meal that was never saved');
    await deleteEntry(initial.id);
    onDone();
  }
</script>

{#snippet deleteButton()}
  <button type="button" class="destructive" onclick={remove}>{t('deleteEntry')}</button>
{/snippet}

{#if adding}
  <FoodPicker title={t('addFood')} {trackedNutrients} {language} onPick={pickFood} onCancel={() => (adding = false)} />
{:else}
  <form bind:this={form} onsubmit={save}>
    <FullScreenPage
      title={'id' in initial ? t('editMeal') : t('newMeal')}
      {onCancel}
      dirty={formValues !== pristineFormValues}
      destructive={'id' in initial ? deleteButton : undefined}
    >
      <label>
        {t('name')}
        <input bind:value={name} required />
      </label>

      <label>
        {t('time')}
        <input type="datetime-local" bind:value={time} required />
      </label>

      <OccasionSelect bind:occasion />

      {#if draft && draft.portions.length > 0}
        {@const totals = portionTotals(draft.portions, trackedNutrients)}
        <NutrientList title={t('nutrients')} {totals} />
      {/if}

      <AmountList
        legend={t('foods')}
        bind:rows
        view={viewOf}
        removeLabel={t('removePortion')}
        bind:pickedFood
        onAdd={addFood}
      >
        {#snippet addButtons()}
          <p><button type="button" onclick={() => (adding = true)}>{t('addFood')}</button></p>
        {/snippet}
      </AmountList>

      {#if savedAsRecipe}
        <p role="status">{t('savedAsRecipe')}</p>
      {/if}
      {#if deletedFoods.length > 0}
        <div role="alert">
          <p>{t('deletedFoodsBlockRecipe')}</p>
          <ul>
            {#each deletedFoods as name, index (index)}
              <li>{name}</li>
            {/each}
          </ul>
        </div>
      {/if}

      {#snippet actions()}
        <button type="button" disabled={!draft} onclick={saveAsRecipe}>{t('saveAsRecipe')}</button>
        <button type="submit" class="primary" disabled={!draft}>{t('save')}</button>
      {/snippet}
    </FullScreenPage>
  </form>
{/if}

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }

  p {
    margin: 0;
  }

  [role='alert'] {
    color: var(--muted);
  }
</style>
