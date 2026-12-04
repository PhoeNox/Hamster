<script lang="ts">
  import { liveQuery } from 'dexie';
  import type { Snippet } from 'svelte';
  import type { Recipe } from '../domain/recipes';
  import { searchRecipes } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';

  let { onPick, children }: { onPick: (recipe: Recipe) => void; children?: Snippet } = $props();

  let query = $state('');
  const results = $derived.by(() => {
    const currentQuery = query;
    return liveQuery(() => searchRecipes(currentQuery));
  });
</script>

<div class="search-bar">
  <input type="search" bind:value={query} placeholder={t('searchRecipes')} aria-label={t('searchRecipes')} />
</div>

{@render children?.()}

{#if $results}
  {#if $results.length === 0}
    <p class="empty">{t('noRecipesFound')}</p>
  {:else}
    <ul class="rows">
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
  }

  .empty {
    color: var(--muted);
    text-align: center;
  }
</style>
