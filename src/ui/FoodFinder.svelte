<script lang="ts">
  import { customFoodDraft, importedFoodDraft, type Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
  import BarcodeLookup from './BarcodeLookup.svelte';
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
  let scan = $state.raw<{ barcode: string }>();

  function lookUp(barcode: string) {
    scanning = false;
    scan = { barcode };
  }

  function createCustomDraft() {
    const id = crypto.randomUUID();
    const draft = customFoodDraft(id);
    onDraft(draft);
  }

  function createImportedDraft(imported: Omit<Food, 'id'>) {
    const id = crypto.randomUUID();
    const draft = importedFoodDraft(id, imported);
    onDraft(draft);
  }
</script>

{#if scanning}
  <BarcodeScanner onScan={lookUp} onCancel={() => (scanning = false)} />
{:else}
  <p class="actions">
    <button type="button" onclick={createCustomDraft}>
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

{#key scan}
  {#if scan}
    <BarcodeLookup barcode={scan.barcode} {trackedNutrients} {language} {onPick} {onDraft} />
  {/if}
{/key}

<FoodSearch bind:query {trackedNutrients} {onPick} />
<OpenFoodFactsSearch {query} {language} {trackedNutrients} onImport={createImportedDraft} />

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
</style>
