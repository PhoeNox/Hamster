<script lang="ts">
  import { liveQuery } from 'dexie';
  import { untrack } from 'svelte';
  import { portionOf, portionTotals, type Meal, type MealDraft } from '../domain/diary';
  import type { Food } from '../domain/foods';
  import { mealFromForm, portionRow, type PortionRow } from '../domain/mealForm';
  import { deleteEntry, foodsById, saveEntry, saveMealAsRecipe } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import AmountList from './AmountList.svelte';
  import DeleteAction from './DeleteAction.svelte';
  import Finder from './Finder.svelte';
  import NutrientList from './NutrientList.svelte';
  import { editorSession } from './editorSession.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import OccasionSelect from './OccasionSelect.svelte';
  import { currentSettings } from './settings.svelte';

  let {
    meal,
    onCancel,
    onDone,
  }: {
    meal: Meal | MealDraft;
    onCancel: () => void;
    onDone: () => void;
  } = $props();

  const trackedNutrients = $derived(currentSettings().trackedNutrients);

  const initial = untrack(() => $state.snapshot(meal));
  let name = $state(initial.name);
  let time = $state(initial.time);
  let occasion = $state(initial.occasion);
  let rows = $state(initial.portions.map(portionRow));

  let adding = $state(false);
  let pickedFood = $state.raw<Food>();
  let form = $state<HTMLFormElement>();
  let savedAsRecipe = $state(false);
  let deletedFoods = $state.raw<string[]>([]);

  const foods = liveQuery(() => foodsById());

  const draft = $derived(mealFromForm(initial, $state.snapshot({ name, time, occasion, rows })));
  const session = editorSession(initial, {
    draft: () => draft,
    save: saveEntry,
    delete: deleteEntry,
    onDone: () => onDone(),
  });

  function viewOf(row: PortionRow) {
    const food = $foods?.get(row.portion.foodId);
    const servings = food?.servings ?? [];
    return { name: row.portion.name, units: { kind: 'food' as const, baseUnit: row.portion.baseUnit, servings } };
  }

  function pickFood(food: Food) {
    pickedFood = food;
    adding = false;
  }

  function addFood(food: Food, amount: number) {
    const portion = portionOf(food, amount);
    const row = portionRow(portion);
    rows.push(row);
  }

  async function saveAsRecipe() {
    if (!form) throw new Error('Save as Recipe ran before the Meal form was mounted');
    if (!form.reportValidity()) return;
    if (!draft) throw new Error('Saved a Meal with an invalid amount as a Recipe');
    const result = await saveMealAsRecipe(draft);
    deletedFoods = result.deletedFoods;
    savedAsRecipe = deletedFoods.length === 0;
  }
</script>

{#snippet deleteAction()}
  <DeleteAction label={t('deleteEntry')} {session} />
{/snippet}

{#if adding}
  <Finder mode="pickFood" title={t('addFood')} onPick={pickFood} onCancel={() => (adding = false)} />
{:else}
  <form bind:this={form} onsubmit={session.save}>
    <FullScreenPage
      title={session.saved ? t('editMeal') : t('newMeal')}
      {onCancel}
      dirty={session.dirty}
      destructive={session.saved ? deleteAction : undefined}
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
