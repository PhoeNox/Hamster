<script lang="ts">
  import { untrack } from 'svelte';
  import { customFoodDraft, type FoodDraft } from '../domain/foods';
  import type { Resolve } from '../openFoodFacts/resolve';
  import { t } from '../i18n/i18n.svelte';

  let {
    barcode,
    resolve,
    onDraft,
  }: {
    barcode: string;
    resolve: Resolve;
    onDraft: (draft: FoodDraft) => void;
  } = $props();

  let status = $state<'busy' | 'unknown' | 'failed'>();

  $effect(() => {
    const scanned = barcode;
    untrack(() => lookUp(scanned));
  });

  async function lookUp(scanned: string) {
    status = 'busy';
    const unresolved = await resolve(scanned);
    if (unresolved) status = unresolved;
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
