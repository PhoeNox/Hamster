<script lang="ts">
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { fetchByBarcode } from '../openFoodFacts/client';
  import { toFoodDraft } from '../openFoodFacts/mapping';
  import { findFoodByBarcode } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import BarcodeScanner from './BarcodeScanner.svelte';
  import FoodEditor from './FoodEditor.svelte';
  import FoodSearch from './FoodSearch.svelte';
  import OpenFoodFactsSearch from './OpenFoodFactsSearch.svelte';

  let {
    trackedNutrients,
    language,
    onBack,
  }: { trackedNutrients: NutrientKey[]; language: Language; onBack: () => void } = $props();

  let editing = $state.raw<Food>();
  let query = $state('');
  let scanning = $state(false);
  let lookup = $state.raw<{ barcode: string; status: 'busy' | 'unknown' | 'failed' }>();

  function newFood(barcode?: string) {
    const id = crypto.randomUUID();
    lookup = undefined;
    editing = { id, name: '', baseUnit: 'g', per100: {}, servings: [], barcode, source: 'custom' };
  }

  function importFood(draft: Omit<Food, 'id'>) {
    const id = crypto.randomUUID();
    lookup = undefined;
    editing = { id, ...draft };
  }

  async function lookUp(barcode: string) {
    scanning = false;
    lookup = undefined;
    const local = await findFoodByBarcode(barcode);
    if (local) {
      editing = local;
      return;
    }
    lookup = { barcode, status: 'busy' };
    try {
      const product = await fetchByBarcode(barcode);
      if (!product) {
        lookup = { barcode, status: 'unknown' };
        return;
      }
      const draft = toFoodDraft(product, trackedNutrients, language);
      importFood(draft);
    } catch (error) {
      console.error(error);
      lookup = { barcode, status: 'failed' };
    }
  }
</script>

{#if editing}
  <FoodEditor food={editing} {trackedNutrients} onDone={() => (editing = undefined)} />
{:else}
  <header>
    <h1>{t('foods')}</h1>
    <button type="button" onclick={onBack}>{t('back')}</button>
  </header>

  <main>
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

    <FoodSearch bind:query {trackedNutrients} onPick={(food) => (editing = food)} />
    <OpenFoodFactsSearch {query} {language} {trackedNutrients} onImport={importFood} />
  </main>
{/if}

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
