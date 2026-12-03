<script lang="ts">
  import { untrack } from 'svelte';
  import { portionOf, type Meal, type Portion } from '../domain/diary';
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import { recipeFromMeal } from '../domain/recipes';
  import { deleteEntry, saveEntry, saveRecipe } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import FoodSearch from './FoodSearch.svelte';

  let {
    meal,
    trackedNutrients,
    isNew,
    onDone,
  }: { meal: Meal; trackedNutrients: NutrientKey[]; isNew: boolean; onDone: () => void } = $props();

  const initial = untrack(() => $state.snapshot(meal));
  let name = $state(initial.name);
  let time = $state(initial.time);
  let portions = $state<Portion[]>(initial.portions);

  let adding = $state(false);
  let pickedFood = $state.raw<Food>();
  let pickedQuantity = $state(100);
  let pickedServingIndex = $state(-1);
  let form = $state<HTMLFormElement>();
  let savedAsRecipe = $state(false);

  const draft = $derived<Meal>({ ...initial, name: name.trim(), time, portions: $state.snapshot(portions) });

  function pickFood(food: Food) {
    pickedFood = food;
    pickedQuantity = 100;
    pickedServingIndex = -1;
  }

  function addPickedFood(food: Food) {
    const servingAmount = food.servings[pickedServingIndex]?.amount ?? 1;
    const portion = portionOf(food, pickedQuantity * servingAmount);
    portions.push(portion);
    pickedFood = undefined;
    adding = false;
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
    if (!form!.reportValidity()) return;
    const recipe = recipeFromMeal(draft);
    await saveRecipe(recipe);
    savedAsRecipe = true;
  }

  async function remove() {
    await deleteEntry(initial.id);
    onDone();
  }
</script>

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
        <div class="portion">
          <span>{food.name}</span>
          <input type="number" min="0" step="any" bind:value={pickedQuantity} aria-label={t('amount')} />
          <select bind:value={pickedServingIndex} aria-label={t('servings')}>
            <option value={-1}>{food.baseUnit}</option>
            {#each food.servings as serving, servingIndex (servingIndex)}
              <option value={servingIndex}>{serving.name}</option>
            {/each}
          </select>
          <button type="button" onclick={() => addPickedFood(food)}>{t('add')}</button>
        </div>
      {:else if adding}
        <FoodSearch {trackedNutrients} onPick={pickFood} />
      {:else}
        <p><button type="button" onclick={() => (adding = true)}>{t('addFood')}</button></p>
      {/if}
    </fieldset>

    <button type="submit">{t('save')}</button>
    <button type="button" onclick={saveAsRecipe}>{t('saveAsRecipe')}</button>
    {#if savedAsRecipe}
      <p role="status">{t('savedAsRecipe')}</p>
    {/if}
    {#if !isNew}
      <button type="button" onclick={remove}>{t('deleteEntry')}</button>
    {/if}
  </main>
</form>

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
</style>
