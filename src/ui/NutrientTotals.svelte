<script lang="ts">
  import { nutrientCatalog, type NutrientKey, type Totals } from '../domain/nutrients';
  import { targetStatus, type TargetsByNutrient } from '../domain/targets';
  import { formatNumber, nutrientName, t } from '../i18n/i18n.svelte';

  let {
    totals,
    trackedNutrients,
    missingLabel,
    targets = {},
  }: { totals: Totals; trackedNutrients: NutrientKey[]; missingLabel: string; targets?: TargetsByNutrient } = $props();
</script>

<dl>
  {#each trackedNutrients as key (key)}
    {@const total = totals.total[key] ?? 0}
    {@const target = targets[key]}
    <dt>{nutrientName(key)}</dt>
    <dd>
      {formatNumber(total)} {nutrientCatalog[key].unit}
      {#if target}
        {@const status = targetStatus(total, target)}
        <span class="target {status}">
          {#if target.min === undefined}
            ≤ {formatNumber(target.max ?? 0)}
          {:else if target.max === undefined}
            ≥ {formatNumber(target.min)}
          {:else}
            {formatNumber(target.min)}–{formatNumber(target.max)}
          {/if}
          {nutrientCatalog[key].unit} · {t(status)}
        </span>
      {/if}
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

  .target,
  .incomplete {
    display: block;
    font-size: 0.85rem;
  }

  .target {
    color: var(--accent);
  }

  .target.below,
  .target.above {
    color: var(--warning);
    font-weight: bold;
  }

  .incomplete {
    color: var(--muted);
  }
</style>
