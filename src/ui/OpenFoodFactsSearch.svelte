<script lang="ts">
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { fetchByBarcode, searchByName } from '../openFoodFacts/client';
  import { productName, toFoodDraft, type OffProduct } from '../openFoodFacts/mapping';
  import { t } from '../i18n/i18n.svelte';

  let {
    query,
    language,
    trackedNutrients,
    onImport,
  }: {
    query: string;
    language: Language;
    trackedNutrients: NutrientKey[];
    onImport: (draft: Omit<Food, 'id'>) => void;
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
    await whileBusy(async () => {
      const product = await fetchByBarcode(code);
      if (!product) throw new Error(`Open Food Facts has no product ${code}`);
      const draft = toFoodDraft(product, trackedNutrients, language);
      onImport(draft);
    });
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
    <ul>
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
    gap: 1rem;
    text-align: start;
  }

  .hint {
    color: var(--muted);
  }
</style>
