<script lang="ts">
  import { liveQuery } from 'dexie';
  import { missingNutrients, type Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import { searchFoods } from '../storage/db';
  import { nutrientName, t } from '../i18n/i18n.svelte';

  let {
    trackedNutrients,
    onPick,
    query = $bindable(''),
  }: { trackedNutrients: NutrientKey[]; onPick: (food: Food) => void; query?: string } = $props();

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
        {@const missing = missingNutrients(food, trackedNutrients)}
        <li>
          <button type="button" class:incomplete={missing.length > 0} onclick={() => onPick(food)}>
            <span>
              {food.name}
              {#if missing.length > 0}
                <span class="missing">{t('missingValues')}: {missing.map(nutrientName).join(', ')}</span>
              {/if}
            </span>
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

  .incomplete {
    border-style: dashed;
    border-color: var(--missing);
  }

  .missing {
    display: block;
    font-size: 0.85rem;
    color: var(--missing);
  }

  .unit,
  .empty {
    color: var(--muted);
  }

  .empty {
    text-align: center;
  }
</style>
