<script lang="ts">
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { fetchByBarcode } from '../openFoodFacts/client';
  import { toFoodDraft } from '../openFoodFacts/mapping';
  import { findFoodByBarcode } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import BarcodeScanner from './BarcodeScanner.svelte';
  import FoodSearch from './FoodSearch.svelte';
  import OpenFoodFactsSearch from './OpenFoodFactsSearch.svelte';

  let {
    trackedNutrients,
    language,
    onPick,
    onDraft,
  }: {
    trackedNutrients: NutrientKey[];
    language: Language;
    onPick: (food: Food) => void;
    onDraft: (draft: Food) => void;
  } = $props();

  let query = $state('');
  let scanning = $state(false);
  let lookup = $state.raw<{ barcode: string; status: 'busy' | 'unknown' | 'failed' }>();

  function newFood(barcode?: string) {
    const id = crypto.randomUUID();
    const draft: Food = { id, name: '', baseUnit: 'g', per100: {}, servings: [], barcode, source: 'custom' };
    onDraft(draft);
  }

  function importFood(imported: Omit<Food, 'id'>) {
    const id = crypto.randomUUID();
    const draft: Food = { id, ...imported };
    onDraft(draft);
  }

  async function lookUp(barcode: string) {
    scanning = false;
    lookup = undefined;
    const local = await findFoodByBarcode(barcode);
    if (local) {
      onPick(local);
      return;
    }
    lookup = { barcode, status: 'busy' };
    try {
      const product = await fetchByBarcode(barcode);
      if (!product) {
        lookup = { barcode, status: 'unknown' };
        return;
      }
      const imported = toFoodDraft(product, trackedNutrients, language);
      importFood(imported);
    } catch (error) {
      console.error(error);
      lookup = { barcode, status: 'failed' };
    }
  }
</script>

{#if scanning}
  <BarcodeScanner onScan={lookUp} onCancel={() => (scanning = false)} />
{:else}
  <p class="actions">
    <button type="button" onclick={() => newFood()}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
        <path d="M5 12h14M12 5v14" />
      </svg>
      {t('newFood')}
    </button>
    <button type="button" onclick={() => (scanning = true)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8 7v10M12 7v10M17 7v10" />
      </svg>
      {t('scanBarcode')}
    </button>
  </p>
{/if}

{#if lookup?.status === 'busy'}
  <p class="hint">{t('lookingUp')} {lookup.barcode}</p>
{:else if lookup?.status === 'failed'}
  <p class="hint">{t('openFoodFactsUnavailable')}</p>
{:else if lookup?.status === 'unknown'}
  {@const barcode = lookup.barcode}
  <p class="hint">{t('unknownBarcode')} {barcode}</p>
  <p class="actions">
    <button type="button" onclick={() => newFood(barcode)}>{t('newFoodWithBarcode')}</button>
  </p>
{/if}

<FoodSearch bind:query {trackedNutrients} {onPick} />
<OpenFoodFactsSearch {query} {language} {trackedNutrients} onImport={importFood} />

<style>
  .actions {
    display: flex;
    gap: var(--space-2);
    margin: 0;
  }

  .actions button {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
  }

  .hint {
    color: var(--muted);
    text-align: center;
  }
</style>
