<script lang="ts">
  import { nutrientCatalog, type NutrientKey, type Totals } from '../domain/nutrients';
  import { formatNumber, nutrientName, t, tCount } from '../i18n/i18n.svelte';
  import NutrientSwatch from './NutrientSwatch.svelte';

  let { totals, trackedNutrients }: { totals: Totals; trackedNutrients: NutrientKey[] } = $props();
</script>

<dl>
  {#each trackedNutrients as key (key)}
    {@const total = totals.total[key] ?? 0}
    {@const missing = totals.missing[key] ?? 0}
    <dt><NutrientSwatch nutrient={key} />{nutrientName(key)}</dt>
    <dd>
      {formatNumber(total)} {nutrientCatalog[key].unit}
      {#if missing > 0}
        <span class="incomplete">{t('incomplete')}: {tCount('foodWithoutValueCountOne', 'foodWithoutValueCount', missing)}</span>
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
