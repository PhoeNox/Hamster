<script lang="ts">
  import { untrack } from 'svelte';
  import { portionAmounts } from '../domain/amountList';
  import { portionTotals, type Meal, type MealDraft } from '../domain/diary';
  import { mealFromForm } from '../domain/mealForm';
  import { deleteEntry, saveEntry, saveMealAsRecipe } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import AmountList from './AmountList.svelte';
  import { amountList } from './amountList.svelte';
  import DeleteAction from './DeleteAction.svelte';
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
  const portions = amountList(initial.portions, portionAmounts);

  let form = $state<HTMLFormElement>();
  let savedAsRecipe = $state(false);
  let deletedFoods = $state.raw<string[]>([]);

  const draft = $derived(mealFromForm(initial, { name, time, occasion, portions: portions.items }));
  const session = editorSession(initial, {
    draft: () => draft,
    save: saveEntry,
    delete: deleteEntry,
    onDone: () => onDone(),
  });

  async function saveAsRecipe() {
    if (!form) throw new Error('Save as Recipe ran before the Meal form was mounted');
    if (!form.reportValidity()) return;
    if (!draft) throw new Error('Saved a Meal with an invalid amount as a Recipe');
    const written = await saveMealAsRecipe(draft);
    deletedFoods = written.ok ? [] : written.refusal.foods;
    savedAsRecipe = written.ok;
  }
</script>

{#snippet deleteAction()}
  <DeleteAction label={t('deleteEntry')} {session} />
{/snippet}

<AmountList list={portions} legend={t('foods')} addLabel={t('addFood')} removeLabel={t('removePortion')}>
  {#snippet page(portionsFieldset)}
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

        {@render portionsFieldset()}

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
  {/snippet}
</AmountList>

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
