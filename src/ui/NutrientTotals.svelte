<script lang="ts">
  import { nutrientCatalog, type NutrientKey, type Totals } from '../domain/nutrients';
  import { formatNumber, nutrientName, t } from '../i18n/i18n.svelte';

  let {
    totals,
    trackedNutrients,
    missingLabel,
  }: { totals: Totals; trackedNutrients: NutrientKey[]; missingLabel: string } = $props();
</script>

<dl>
  {#each trackedNutrients as key (key)}
    {@const total = totals.total[key] ?? 0}
    <dt>{nutrientName(key)}</dt>
    <dd>
      {formatNumber(total)} {nutrientCatalog[key].unit}
      {#if totals.missing[key]}
        <span class="incomplete">{t('incomplete')} ({missingLabel}: {totals.missing[key]})</span>
      {/if}
    </dd>
  {/each}
</dl>

<style>
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.25rem 1rem;
    margin: 0;
  }

  dd {
    margin: 0;
    text-align: end;
  }

  .incomplete {
    display: block;
    font-size: 0.85rem;
    color: var(--muted);
  }
</style>
