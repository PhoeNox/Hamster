<script lang="ts">
  import { searchByName } from '../openFoodFacts/client';
  import { hasName, productName, type OffProduct } from '../openFoodFacts/mapping';
  import type { Resolve } from '../openFoodFacts/resolve';
  import { t } from '../i18n/i18n.svelte';
  import { currentSettings } from './settings.svelte';

  let { query, resolve }: { query: string; resolve: Resolve } = $props();

  const language = $derived(currentSettings().language);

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

  async function importProduct(product: OffProduct) {
    status = 'busy';
    const shownName = hasName(product, language) ? productName(product, language) : undefined;
    const unresolved = await resolve(product.code, shownName);
    status = 'idle';
    if (unresolved) status = 'failed';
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
          <button type="button" disabled={status === 'busy'} onclick={() => importProduct(product)}>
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
