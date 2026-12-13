<script lang="ts">
  import type { Food, FoodDraft } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
  import BarcodeLookup from './BarcodeLookup.svelte';
  import BarcodeScanner from './BarcodeScanner.svelte';
  import FoodEditor from './FoodEditor.svelte';
  import FullScreenPage from './FullScreenPage.svelte';

  let {
    trackedNutrients,
    language,
    onPick,
    onCancel,
  }: {
    trackedNutrients: NutrientKey[];
    language: Language;
    onPick: (food: Food) => void;
    onCancel: () => void;
  } = $props();

  let barcode = $state<string>();
  let draft = $state.raw<FoodDraft>();

  function finishDraft(saved?: Food) {
    if (saved) onPick(saved);
    else onCancel();
  }
</script>

{#if draft}
  <FoodEditor food={draft} {trackedNutrients} onDone={finishDraft} />
{:else if barcode}
  <FullScreenPage title={t('scanBarcode')} {onCancel}>
    <BarcodeLookup {barcode} {trackedNutrients} {language} {onPick} onDraft={(created) => (draft = created)} />
  </FullScreenPage>
{:else}
  <BarcodeScanner onScan={(scanned) => (barcode = scanned)} {onCancel} />
{/if}
