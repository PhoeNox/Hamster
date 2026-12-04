<script lang="ts">
  import { untrack } from 'svelte';
  import { portionOf, type Meal, type Portion } from '../domain/diary';
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { deleteEntry, saveEntry, saveMealAsRecipe } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import FoodPicker from './FoodPicker.svelte';
  import PickedFood from './PickedFood.svelte';

  let {
    meal,
    trackedNutrients,
    language,
    isNew,
    onDone,
  }: { meal: Meal; trackedNutrients: NutrientKey[]; language: Language; isNew: boolean; onDone: () => void } = $props();

  const initial = untrack(() => $state.snapshot(meal));
  let name = $state(initial.name);
  let time = $state(initial.time);
  let portions = $state<Portion[]>(initial.portions);

  let adding = $state(false);
  let pickedFood = $state.raw<Food>();
  let form = $state<HTMLFormElement>();
  let savedAsRecipe = $state(false);
  let deletedFoods = $state.raw<string[]>([]);

  const draft = $derived<Meal>({ ...initial, name: name.trim(), time, portions: $state.snapshot(portions) });

  function pickFood(food: Food) {
    pickedFood = food;
    adding = false;
  }

  function addPickedFood(food: Food, amount: number) {
    const portion = portionOf(food, amount);
    portions.push(portion);
    pickedFood = undefined;
  }

  function removePortion(index: number) {
    portions.splice(index, 1);
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    await saveEntry(draft);
    onDone();
  }

  async function saveAsRecipe() {
    if (!form) throw new Error('Save as Recipe ran before the Meal form was mounted');
    if (!form.reportValidity()) return;
    const result = await saveMealAsRecipe(draft);
    deletedFoods = result.deletedFoods;
    savedAsRecipe = deletedFoods.length === 0;
  }

  async function remove() {
    await deleteEntry(initial.id);
    onDone();
  }
</script>

{#if adding}
  <FoodPicker title={t('addFood')} {trackedNutrients} {language} onPick={pickFood} onCancel={() => (adding = false)} />
{:else}
  <form bind:this={form} onsubmit={save}>
    <header>
      <h1>{isNew ? t('newMeal') : t('editMeal')}</h1>
      <button type="button" onclick={onDone}>{t('cancel')}</button>
    </header>

    <main>
      <label>
        {t('name')}
        <input bind:value={name} required />
      </label>

      <label>
        {t('time')}
        <input type="datetime-local" bind:value={time} required />
      </label>

      <fieldset>
        <legend>{t('foods')}</legend>
        {#each portions as portion, index (portion)}
          <div class="portion">
            <span>{portion.name}</span>
            <input type="number" min="0" step="any" bind:value={portion.amount} required aria-label={t('amount')} />
            <span>{portion.baseUnit}</span>
            <button type="button" aria-label={t('removeFood')} onclick={() => removePortion(index)}>×</button>
          </div>
        {/each}

        {#if pickedFood}
          {@const food = pickedFood}
          <PickedFood {food} onAdd={(amount) => addPickedFood(food, amount)} />
        {:else}
          <p><button type="button" onclick={() => (adding = true)}>{t('addFood')}</button></p>
        {/if}
      </fieldset>

      <button type="submit">{t('save')}</button>
      <button type="button" onclick={saveAsRecipe}>{t('saveAsRecipe')}</button>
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
      {#if !isNew}
        <button type="button" onclick={remove}>{t('deleteEntry')}</button>
      {/if}
    </main>
  </form>
{/if}

<style>
  main {
    display: grid;
    gap: 1rem;
  }

  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }

  fieldset {
    display: grid;
    gap: 0.5rem;
    border: 1px solid var(--muted);
    border-radius: 0.5rem;
  }

  .portion {
    display: grid;
    grid-template-columns: 1fr 6rem auto auto;
    align-items: center;
    gap: 0.5rem;
  }

  p {
    margin: 0;
  }

  [role='alert'] {
    color: var(--muted);
  }
</style>
