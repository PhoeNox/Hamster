<script lang="ts">
  import { nutrientCatalog, type Totals } from '../domain/nutrients';
  import type { TargetStatus, TargetsByNutrient } from '../domain/targets';
  import { totalsOverview, type NutrientBar } from '../domain/totalsOverview';
  import { formatNumber, nutrientName, t, tCount } from '../i18n/i18n.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import { nutrientColour } from './NutrientSwatch.svelte';

  let { totals, targets }: { totals: Totals; targets: TargetsByNutrient } = $props();

  const statusIcons: Record<TargetStatus, IconName> = { within: 'check', below: 'arrowDown', above: 'arrowUp' };

  let expanded = $state(false);

  const overview = $derived(totalsOverview(totals, targets));
  const visibleRows = $derived(expanded ? overview.rows : overview.rows.filter((row) => row.shownByDefault));

  function percent(fraction: number): string {
    return `${fraction * 100}%`;
  }

  function targetText({ nutrient, target }: NutrientBar): string {
    const unit = nutrientCatalog[nutrient].unit;
    if (target?.max === undefined) return `${t('atLeast')} ${formatNumber(target?.min ?? 0)} ${unit}`;
    if (target.min === undefined) return `${t('atMost')} ${formatNumber(target.max)} ${unit}`;
    return `${formatNumber(target.min)}–${formatNumber(target.max)} ${unit}`;
  }
</script>

{#snippet bar(row: NutrientBar)}
  <div class="bar" aria-hidden="true">
    {#if row.band}
      <div class="band" style:left={percent(row.band.from)} style:width={percent(row.band.to - row.band.from)}></div>
    {/if}
    <div class="fill" style:width={percent(row.fill)} style:background={nutrientColour(row.nutrient)}></div>
    {#if row.minMark !== undefined}
      <div class="mark" style:left={percent(row.minMark)}></div>
    {/if}
    {#if row.maxMark !== undefined}
      <div class="mark max" style:left={percent(row.maxMark)}></div>
    {/if}
  </div>
{/snippet}

{#snippet details(row: NutrientBar)}
  {#if row.status}
    <div class="target">
      <span class="muted">{targetText(row)}</span>
      <span class="status {row.status}">
        <Icon name={statusIcons[row.status]} size={16} />
        {t(row.status)}
      </span>
    </div>
  {/if}
  {#if row.state === 'incomplete'}
    <span class="incomplete">
      {t('incomplete')}: {tCount('entryWithoutValueCountOne', 'entryWithoutValueCount', row.missing)}
    </span>
  {/if}
{/snippet}

<div class="overview">
  {#if overview.hero}
    {@const hero = overview.hero}
    <section class="hero" aria-label={nutrientName('energy')}>
      <p class="headline">
        {#if hero.state === 'unknown'}
          <span class="hero-value">{t('unknownValue')}</span>
          <span class="muted">{nutrientName('energy')}</span>
        {:else}
          {@const roundedTotal = Math.round(hero.value)}
          <span class="hero-value">{formatNumber(roundedTotal)}</span>
          <span class="muted">{nutrientCatalog.energy.unit} {nutrientName('energy')}</span>
        {/if}
      </p>
      {@render bar(hero)}
      {@render details(hero)}
    </section>
  {/if}

  {#if overview.rows.length > 0}
    <section class="rows" aria-label={t('totals')}>
      {#each visibleRows as row (row.nutrient)}
        <div class="row">
          <p class="headline">
            <span>{nutrientName(row.nutrient)}</span>
            {#if row.state === 'unknown'}
              <span class="muted">{t('unknownValue')}</span>
            {:else}
              <span><strong>{formatNumber(row.value)}</strong> <span class="muted">{nutrientCatalog[row.nutrient].unit}</span></span>
            {/if}
          </p>
          {@render bar(row)}
          {@render details(row)}
        </div>
      {/each}
      {#if overview.hiddenCount > 0}
        <button type="button" class="expander" aria-expanded={expanded} onclick={() => (expanded = !expanded)}>
          {expanded ? t('showFewerNutrients') : tCount('showMoreNutrientsOne', 'showMoreNutrients', overview.hiddenCount)}
        </button>
      {/if}
    </section>
  {/if}
</div>

<style>
  .overview,
  section {
    display: flex;
    flex-direction: column;
  }

  .overview {
    gap: var(--space-6);
    margin-block: var(--space-4);
  }

  .hero {
    gap: var(--space-2);
  }

  .rows {
    gap: var(--space-5);
    padding: var(--space-5) var(--space-4);
    border-radius: var(--radius-l);
    background: var(--card);
  }

  .row {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .headline {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--space-3);
    margin: 0;
  }

  .hero .headline {
    justify-content: start;
  }

  .hero-value {
    font-family: var(--font-display);
    font-size: var(--text-hero);
    font-weight: 600;
    line-height: 0.95;
    letter-spacing: -0.02em;
  }

  .hero .muted {
    font-size: var(--text-l);
  }

  strong {
    font-weight: 600;
  }

  .bar {
    position: relative;
    height: 0.5rem;
    border-radius: var(--radius-pill);
    background: var(--track);
    overflow: hidden;
  }

  .hero .bar {
    height: 0.875rem;
  }

  .bar > div {
    position: absolute;
    top: 0;
    bottom: 0;
  }

  .band {
    background: repeating-linear-gradient(-45deg, var(--target-band) 0 3px, transparent 3px 6px);
  }

  .fill {
    left: 0;
    border-radius: inherit;
    background: var(--neutral);
  }

  .hero .fill {
    background: var(--accent);
  }

  .mark {
    width: 2px;
    background: var(--ink);
  }

  .mark.max {
    translate: -100%;
  }

  .target {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    font-size: var(--text-s);
  }

  .status {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-weight: 600;
    color: var(--warning);
  }

  .status.within {
    color: var(--accent);
  }

  .incomplete {
    align-self: flex-start;
    padding: var(--space-half) var(--space-2);
    border: 1px dashed var(--muted);
    border-radius: var(--radius-pill);
    font-size: var(--text-s);
    color: var(--muted);
  }

  .muted {
    color: var(--muted);
  }

  .expander {
    border-color: var(--line);
    background: transparent;
    color: var(--accent);
    font-weight: 600;
  }
</style>
