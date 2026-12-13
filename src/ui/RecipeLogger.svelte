<script lang="ts">
  import { untrack } from 'svelte';
  import { timeOnDay, type Occasion } from '../domain/diary';
  import { logRecipe, type Recipe } from '../domain/recipes';
  import { foodsById, recipesById, saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import OccasionSelect from './OccasionSelect.svelte';
  import RecipeSearch from './RecipeSearch.svelte';

  let { day, occasion: initialOccasion, onDone }: { day: string; occasion: Occasion; onDone: () => void } = $props();

  const now = new Date();
  let picked = $state.raw<Recipe>();
  let servingsEaten = $state(1);
  let time = $state(untrack(() => timeOnDay(day, now)));
  let occasion = $state(untrack(() => initialOccasion));

  async function log(event: SubmitEvent) {
    event.preventDefault();
    if (!picked) throw new Error('A Recipe was logged before one was picked');
    const foods = await foodsById();
    const recipes = await recipesById();
    const id = crypto.randomUUID();
    const meal = logRecipe(id, picked, servingsEaten, foods, recipes, time, occasion);
    await saveEntry(meal);
    onDone();
  }
</script>

{#snippet saveButton()}
  <button type="submit" class="primary">{t('save')}</button>
{/snippet}

<form onsubmit={log}>
  <FullScreenPage title={t('logRecipe')} onCancel={onDone} actions={picked ? saveButton : undefined}>
    {#if picked}
      <h2>{picked.name}</h2>

      <label>
        {t('servingsEaten')}
        <input type="number" inputmode="decimal" min="0" step="any" bind:value={servingsEaten} required />
      </label>

      <label>
        {t('time')}
        <input type="datetime-local" bind:value={time} required />
      </label>

      <OccasionSelect bind:occasion />
    {:else}
      <RecipeSearch onPick={(recipe) => (picked = recipe)} />
    {/if}
  </FullScreenPage>
</form>

<style>
  h2 {
    font-size: var(--text-l);
    margin: 0;
  }

  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }

  label input[type='number'] {
    width: 7rem;
  }
</style>
