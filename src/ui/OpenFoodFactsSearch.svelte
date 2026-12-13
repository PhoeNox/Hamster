<script lang="ts">
  import type { Food, FoodDraft } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { searchByName } from '../openFoodFacts/client';
  import { productName, type OffProduct } from '../openFoodFacts/mapping';
  import { resolveBarcode } from '../openFoodFacts/resolve';
  import { t } from '../i18n/i18n.svelte';

  let {
    query,
    language,
    trackedNutrients,
    onPick,
    onImport,
  }: {
    query: string;
    language: Language;
    trackedNutrients: NutrientKey[];
    onPick: (food: Food) => void;
    onImport: (draft: FoodDraft) => void;
  } = $props();

  let status = $state<'idle' | 'busy' | 'failed'>('idle');
  let searched = $state.raw<{ query: string; products: OffProduct[] }>();
  const products = $derived(searched?.query === query.trim() ? searched.products : undefined);

  async function search() {
    const currentQuery = query.trim();
    await whileBusy(async () => {
      const found = await searchByName(currentQuery, language);
      searched = { query: currentQuery, products: found };
    });
  }

  async function importProduct(code: string) {
    status = 'busy';
    const resolution = await resolveBarcode(code, trackedNutrients, language);
    status = 'idle';
    if (resolution.kind === 'stored') onPick(resolution.food);
    else if (resolution.kind === 'imported') onImport(resolution.draft);
    else status = 'failed';
  }

  async function whileBusy(work: () => Promise<void>) {
    status = 'busy';
    try {
      await work();
      status = 'idle';
    } catch (error) {
      console.error(error);
      status = 'failed';
    }
  }
</script>

<p>
  <button type="button" onclick={search} disabled={!query.trim() || status === 'busy'}>
    {status === 'busy' ? t('searching') : t('searchOpenFoodFacts')}
  </button>
</p>

{#if status === 'failed'}
  <p class="hint">{t('openFoodFactsUnavailable')}</p>
{/if}

{#if products}
  {#if products.length === 0}
    <p class="hint">{t('noProductsFound')}</p>
  {:else}
    <ul class="rows">
      {#each products as product (product.code)}
        <li>
          <button type="button" disabled={status === 'busy'} onclick={() => importProduct(product.code)}>
            {productName(product, language)}
            <span class="hint">{product.quantity ?? ''}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  <p class="hint">{t('openFoodFactsAttribution')}</p>
{/if}

<style>
  p {
    text-align: center;
  }

  .hint {
    color: var(--muted);
  }
</style>
