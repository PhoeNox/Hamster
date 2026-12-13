<script lang="ts">
  import { untrack } from 'svelte';
  import { customFoodDraft, type Food, type FoodDraft } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { resolveBarcode } from '../openFoodFacts/resolve';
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
    onDraft: (draft: FoodDraft) => void;
  } = $props();

  let status = $state<'busy' | 'unknown' | 'failed'>();

  $effect(() => {
    const scanned = barcode;
    untrack(() => lookUp(scanned));
  });

  async function lookUp(scanned: string) {
    status = 'busy';
    const resolution = await resolveBarcode(scanned, trackedNutrients, language);
    if (resolution.kind === 'stored') onPick(resolution.food);
    else if (resolution.kind === 'imported') onDraft(resolution.draft);
    else status = resolution.kind;
  }

  function createCustomDraft() {
    const draft = customFoodDraft(barcode);
    onDraft(draft);
  }
</script>

{#if status === 'busy'}
  <p class="hint">{t('lookingUp')} {barcode}</p>
{:else if status === 'failed'}
  <p class="hint">{t('openFoodFactsUnavailable')}</p>
{:else if status === 'unknown'}
  <p class="hint">{t('unknownBarcode')} {barcode}</p>
  <button type="button" onclick={createCustomDraft}>{t('newFoodWithBarcode')}</button>
{/if}

<style>
  .hint {
    color: var(--muted);
    text-align: center;
  }
</style>
