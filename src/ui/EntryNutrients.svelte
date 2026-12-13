<script lang="ts">
  import { portionTotals, type Portion } from '../domain/diary';
  import { nutrientCatalog, type NutrientKey } from '../domain/nutrients';
  import { formatNutrient, nutrientName, t, tCount } from '../i18n/i18n.svelte';
  import NutrientSwatch from './NutrientSwatch.svelte';

  let { portions, trackedNutrients }: { portions: Portion[]; trackedNutrients: NutrientKey[] } = $props();

  const totals = $derived(portionTotals(portions, trackedNutrients));
</script>

<section aria-label={t('nutrients')}>
  <h3>{t('nutrients')}</h3>
  <dl>
    {#each totals as total (total.nutrient)}
      <div class="nutrient">
        <dt><NutrientSwatch nutrient={total.nutrient} />{nutrientName(total.nutrient)}</dt>
        <dd>
          {#if total.state === 'unknown'}
            <span class="muted">{t('unknownValue')}</span>
          {:else}
            <strong>{formatNutrient(total.nutrient, total.value)}</strong>
            <span class="muted">{nutrientCatalog[total.nutrient].unit}</span>
            {#if total.state === 'incomplete'}
              <span class="incomplete">{t('incomplete')}: {tCount('foodWithoutValueCountOne', 'foodWithoutValueCount', total.missing)}</span>
            {/if}
          {/if}
        </dd>
      </div>
    {/each}
  </dl>
</section>

<style>
  h3 {
    margin: 0 0 var(--space-2);
  }

  dl {
    margin: 0;
    padding: var(--space-1) var(--space-4);
    border-radius: var(--radius-m);
    background: var(--bg);
  }

  .nutrient {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--space-3);
    padding-block: var(--space-2);
  }

  .nutrient + .nutrient {
    border-top: 1px solid var(--line);
  }

  dd {
    margin: 0;
    text-align: end;
  }

  strong {
    font-weight: 600;
  }

  .muted {
    color: var(--muted);
  }

  .incomplete {
    display: block;
    font-size: var(--text-s);
    color: var(--muted);
  }
</style>
