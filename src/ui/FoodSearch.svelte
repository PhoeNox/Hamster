<script lang="ts">
  import { liveQuery } from 'dexie';
  import type { Food } from '../domain/foods';
  import { searchFoods } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';

  let { onPick, query = $bindable('') }: { onPick: (food: Food) => void; query?: string } = $props();

  const results = $derived.by(() => {
    const currentQuery = query;
    return liveQuery(() => searchFoods(currentQuery));
  });
</script>

<input type="search" bind:value={query} placeholder={t('searchFoods')} aria-label={t('searchFoods')} />

{#if $results}
  {#if $results.length === 0}
    <p class="empty">{t('noFoodsFound')}</p>
  {:else}
    <ul>
      {#each $results as food (food.id)}
        <li>
          <button type="button" onclick={() => onPick(food)}>
            {food.name}
            <span class="unit">{food.baseUnit}</span>
          </button>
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
    display: flex;
    justify-content: space-between;
    text-align: start;
  }

  .unit,
  .empty {
    color: var(--muted);
  }

  .empty {
    text-align: center;
  }
</style>
