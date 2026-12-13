<script lang="ts">
  import { customFoodDraft, importedFoodDraft, type Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
  import BarcodeLookup from './BarcodeLookup.svelte';
  import BarcodeScanner from './BarcodeScanner.svelte';
  import FoodSearch from './FoodSearch.svelte';
  import Icon from './Icon.svelte';
  import OpenFoodFactsSearch from './OpenFoodFactsSearch.svelte';

  let {
    trackedNutrients,
    language,
    offerNewFood,
    onPick,
    onDraft,
  }: {
    trackedNutrients: NutrientKey[];
    language: Language;
    offerNewFood: boolean;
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

<FoodSearch bind:query {trackedNutrients} {onPick}>
  {#if scanning}
    <BarcodeScanner onScan={lookUp} onCancel={() => (scanning = false)} />
  {:else}
    <p class="actions">
      {#if offerNewFood}
        <button type="button" onclick={createCustomDraft}>
          <Icon name="plus" />
          {t('newFood')}
        </button>
      {/if}
      <button type="button" onclick={() => (scanning = true)}>
        <Icon name="scan" />
        {t('scanBarcode')}
      </button>
    </p>
  {/if}

  {#key scan}
    {#if scan}
      <BarcodeLookup barcode={scan.barcode} {trackedNutrients} {language} {onPick} {onDraft} />
    {/if}
  {/key}
</FoodSearch>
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
