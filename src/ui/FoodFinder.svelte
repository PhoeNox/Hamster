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
    <button type="button" onclick={() => newFood()}>{t('newFood')}</button>
    <button type="button" onclick={() => (scanning = true)}>{t('scanBarcode')}</button>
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
    justify-content: center;
    gap: 0.5rem;
  }

  .hint {
    color: var(--muted);
    text-align: center;
  }
</style>
