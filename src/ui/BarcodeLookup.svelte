<script lang="ts">
  import { customFoodDraft, importedFoodDraft, type Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { fetchByBarcode } from '../openFoodFacts/client';
  import { toFoodDraft } from '../openFoodFacts/mapping';
  import { findFoodByBarcode } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';

  let {
    barcode,
    trackedNutrients,
    language,
    onPick,
    onDraft,
  }: {
    barcode: string;
    trackedNutrients: NutrientKey[];
    language: Language;
    onPick: (food: Food) => void;
    onDraft: (draft: Food) => void;
  } = $props();

  let status = $state<'busy' | 'unknown' | 'failed'>();

  $effect(() => {
    lookUp(barcode);
  });

  async function lookUp(scanned: string) {
    const local = await findFoodByBarcode(scanned);
    if (local) {
      onPick(local);
      return;
    }
    status = 'busy';
    try {
      const product = await fetchByBarcode(scanned);
      if (!product) {
        status = 'unknown';
        return;
      }
      const imported = toFoodDraft(product, trackedNutrients, language);
      const id = crypto.randomUUID();
      const draft = importedFoodDraft(id, imported);
      onDraft(draft);
    } catch (error) {
      console.error(error);
      status = 'failed';
    }
  }

  function createCustomDraft() {
    const id = crypto.randomUUID();
    const draft = customFoodDraft(id, barcode);
    onDraft(draft);
  }
</script>

{#if status === 'busy'}
  <p class="hint">{t('lookingUp')} {barcode}</p>
{:else if status === 'failed'}
  <p class="hint">{t('openFoodFactsUnavailable')}</p>
{:else if status === 'unknown'}
  <p class="hint">{t('unknownBarcode')} {barcode}</p>
  <p class="actions">
    <button type="button" onclick={createCustomDraft}>{t('newFoodWithBarcode')}</button>
  </p>
{/if}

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
