<script lang="ts">
  import { liveQuery } from 'dexie';
  import type { Snippet } from 'svelte';
  import { missingNutrients, type Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import { searchFoods } from '../storage/db';
  import { nutrientName, t } from '../i18n/i18n.svelte';

  let {
    trackedNutrients,
    onPick,
    query = $bindable(''),
    children,
  }: { trackedNutrients: NutrientKey[]; onPick: (food: Food) => void; query?: string; children?: Snippet } = $props();

  const results = $derived.by(() => {
    const currentQuery = query;
    return liveQuery(() => searchFoods(currentQuery));
  });
</script>

<div class="search-bar">
  <input type="search" bind:value={query} placeholder={t('searchFoods')} aria-label={t('searchFoods')} />
</div>

{@render children?.()}

{#if $results}
  {#if $results.length === 0}
    <p class="empty">{t('noFoodsFound')}</p>
  {:else}
    <ul class="rows">
      {#each $results as food (food.id)}
        {@const missing = missingNutrients(food, trackedNutrients)}
        <li>
          <button type="button" onclick={() => onPick(food)}>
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
  }

  .missing {
    display: block;
    font-size: var(--text-s);
    color: var(--warning);
  }

  .unit,
  .empty {
    color: var(--muted);
  }

  .empty {
    text-align: center;
  }
</style>
