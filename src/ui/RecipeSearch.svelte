<script lang="ts">
  import { liveQuery } from 'dexie';
  import type { Recipe } from '../domain/recipes';
  import { searchRecipes } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';

  let { onPick }: { onPick: (recipe: Recipe) => void } = $props();

  let query = $state('');
  const results = $derived.by(() => {
    const currentQuery = query;
    return liveQuery(() => searchRecipes(currentQuery));
  });
</script>

<input type="search" bind:value={query} placeholder={t('searchRecipes')} aria-label={t('searchRecipes')} />

{#if $results}
  {#if $results.length === 0}
    <p class="empty">{t('noRecipesFound')}</p>
  {:else}
    <ul>
      {#each $results as recipe (recipe.id)}
        <li>
          <button type="button" onclick={() => onPick(recipe)}>{recipe.name}</button>
        </li>
      {/each}
    </ul>
  {/if}
{/if}

<style>
  input {
    width: 100%;
    box-sizing: border-box;
  }

  ul {
    list-style: none;
    padding: 0;
    display: grid;
    gap: 0.5rem;
  }

  li button {
    width: 100%;
    text-align: start;
  }

  .empty {
    color: var(--muted);
    text-align: center;
  }
</style>
