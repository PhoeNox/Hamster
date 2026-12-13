<script lang="ts">
  import { untrack } from 'svelte';
  import { portionOf, type Meal, type MealDraft, type Portion } from '../domain/diary';
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { deleteEntry, saveEntry, saveMealAsRecipe } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import EntryNutrients from './EntryNutrients.svelte';
  import FoodPicker from './FoodPicker.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import Icon from './Icon.svelte';
  import OccasionSelect from './OccasionSelect.svelte';
  import PickedFood from './PickedFood.svelte';

  let {
    meal,
    trackedNutrients,
    language,
    onDone,
  }: { meal: Meal | MealDraft; trackedNutrients: NutrientKey[]; language: Language; onDone: () => void } = $props();

  const initial = untrack(() => $state.snapshot(meal));
  let name = $state(initial.name);
  let time = $state(initial.time);
  let occasion = $state(initial.occasion);
  let portions = $state<Portion[]>(initial.portions);
  const formValues = $derived(JSON.stringify([name, time, occasion, portions]));
  const pristineFormValues = untrack(() => formValues);

  let adding = $state(false);
  let pickedFood = $state.raw<Food>();
  let form = $state<HTMLFormElement>();
  let savedAsRecipe = $state(false);
  let deletedFoods = $state.raw<string[]>([]);

  const draft = $derived<Meal | MealDraft>({ ...initial, name: name.trim(), time, occasion, portions: $state.snapshot(portions) });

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
      onCancel={onDone}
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

      {#if portions.length > 0}
        <EntryNutrients {portions} {trackedNutrients} />
      {/if}

      <fieldset class="card">
        <legend>{t('foods')}</legend>
        {#each portions as portion, index (portion)}
          <div class="portion">
            <span>{portion.name}</span>
            <input
              type="number"
              inputmode="decimal"
              min="0"
              step="any"
              bind:value={portion.amount}
              required
              aria-label={t('amount')}
            />
            <span>{portion.baseUnit}</span>
            <button type="button" class="remove" aria-label={t('removePortion')} onclick={() => removePortion(index)}>
              <Icon name="trash" />
            </button>
          </div>
        {/each}

        {#if pickedFood}
          {@const food = pickedFood}
          <PickedFood {food} onAdd={(amount) => addPickedFood(food, amount)} />
        {:else}
          <p><button type="button" onclick={() => (adding = true)}>{t('addFood')}</button></p>
        {/if}
      </fieldset>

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
        <button type="button" onclick={saveAsRecipe}>{t('saveAsRecipe')}</button>
        <button type="submit" class="primary">{t('save')}</button>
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

  .portion {
    display: grid;
    grid-template-columns: 1fr 6rem auto auto;
    align-items: center;
    gap: var(--space-2);
  }

  p {
    margin: 0;
  }

  [role='alert'] {
    color: var(--muted);
  }
</style>
