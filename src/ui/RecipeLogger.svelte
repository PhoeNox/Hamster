<script lang="ts">
  import { untrack } from 'svelte';
  import { timeOnDay } from '../domain/diary';
  import { logRecipe, type Recipe } from '../domain/recipes';
  import { foodsById, recipesById, saveEntry } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import RecipeSearch from './RecipeSearch.svelte';

  let { day, onDone }: { day: string; onDone: () => void } = $props();

  const now = new Date();
  let picked = $state.raw<Recipe>();
  let servingsEaten = $state(1);
  let time = $state(untrack(() => timeOnDay(day, now)));

  async function log(event: SubmitEvent) {
    event.preventDefault();
    if (!picked) throw new Error('A Recipe was logged before one was picked');
    const foods = await foodsById();
    const recipes = await recipesById();
    const id = crypto.randomUUID();
    const meal = logRecipe(id, picked, servingsEaten, foods, recipes, time);
    await saveEntry(meal);
    onDone();
  }
</script>

<form onsubmit={log}>
  <header>
    <h1>{t('logRecipe')}</h1>
    <button type="button" onclick={onDone}>{t('cancel')}</button>
  </header>

  <main>
    {#if picked}
      <h2>{picked.name}</h2>

      <label>
        {t('servingsEaten')}
        <input type="number" min="0" step="any" bind:value={servingsEaten} required />
      </label>

      <label>
        {t('time')}
        <input type="datetime-local" bind:value={time} required />
      </label>

      <button type="submit">{t('save')}</button>
    {:else}
      <RecipeSearch onPick={(recipe) => (picked = recipe)} />
    {/if}
  </main>
</form>

<style>
  main {
    display: grid;
    gap: 1rem;
  }

  h2 {
    font-size: 1.1rem;
    margin: 0;
  }

  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }

  label input[type='number'] {
    width: 7rem;
  }
</style>
