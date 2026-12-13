<script lang="ts">
  import { liveQuery } from 'dexie';
  import type { Recipe } from '../domain/recipes';
  import { searchRecipes } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import RecipeRows from './RecipeRows.svelte';

  let { onPick }: { onPick: (recipe: Recipe) => void } = $props();

  let query = $state('');
  const results = $derived.by(() => {
    const currentQuery = query;
    return liveQuery(() => searchRecipes(currentQuery));
  });
</script>

<div class="search-bar">
  <input type="search" bind:value={query} placeholder={t('searchRecipes')} aria-label={t('searchRecipes')} />
</div>

{#if $results}
  {#if $results.length === 0}
    <p class="empty">{t('noRecipesFound')}</p>
  {:else}
    <RecipeRows recipes={$results} {onPick} />
  {/if}
{/if}

<style>
  input {
    width: 100%;
  }

  .empty {
    color: var(--muted);
    text-align: center;
  }
</style>
