<script lang="ts">
  import { nutrientCatalog, type Totals } from '../domain/nutrients';
  import { formatNutrient, nutrientName, t, tCount } from '../i18n/i18n.svelte';
  import NutrientSwatch from './NutrientSwatch.svelte';

  let { totals }: { totals: Totals } = $props();
</script>

<dl>
  {#each totals as total (total.nutrient)}
    <dt><NutrientSwatch nutrient={total.nutrient} />{nutrientName(total.nutrient)}</dt>
    <dd>
      {#if total.state === 'unknown'}
        {t('unknownValue')}
      {:else}
        {formatNutrient(total.nutrient, total.value)} {nutrientCatalog[total.nutrient].unit}
        {#if total.state === 'incomplete'}
          <span class="incomplete">{t('incomplete')}: {tCount('foodWithoutValueCountOne', 'foodWithoutValueCount', total.missing)}</span>
        {/if}
      {/if}
    </dd>
  {/each}
</dl>

<style>
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--space-1) var(--space-4);
    margin: 0;
  }

  dd {
    margin: 0;
    text-align: end;
  }

  .incomplete {
    display: block;
    font-size: var(--text-s);
    color: var(--muted);
  }
</style>
