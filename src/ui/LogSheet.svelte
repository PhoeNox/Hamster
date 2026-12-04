<script module lang="ts">
  export type LogChoice = 'food' | 'recipe' | 'meal' | 'barcode';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { MessageKey } from '../i18n/messages';
  import { t } from '../i18n/i18n.svelte';
  import BottomSheet from './BottomSheet.svelte';

  let { onClose }: { onClose: (choice: LogChoice | undefined) => void } = $props();

  let chosen: LogChoice | undefined;
</script>

{#snippet option(choice: LogChoice, label: MessageKey, description: MessageKey, icon: Snippet)}
  <button type="submit" class="option" onclick={() => (chosen = choice)}>
    <span class="icon">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        {@render icon()}
      </svg>
    </span>
    <span class="text">
      <span class="label">{t(label)}</span>
      <span class="description">{t(description)}</span>
    </span>
  </button>
{/snippet}

{#snippet apple()}
  <path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z" />
  <path d="M10 2c1 .5 2 2 2 5" />
{/snippet}

{#snippet book()}
  <path d="M12 7v14" />
  <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
{/snippet}

{#snippet layers()}
  <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
  <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
  <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
{/snippet}

{#snippet scan()}
  <path d="M3 7V5a2 2 0 0 1 2-2h2" />
  <path d="M17 3h2a2 2 0 0 1 2 2v2" />
  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
  <path d="M8 7v10" />
  <path d="M12 7v10" />
  <path d="M17 7v10" />
{/snippet}

<BottomSheet title={t('log')} onClose={() => onClose(chosen)}>
  <form method="dialog">
    {@render option('food', 'logFood', 'logFoodDescription', apple)}
    {@render option('recipe', 'logRecipe', 'logRecipeDescription', book)}
    {@render option('meal', 'newMeal', 'newMealDescription', layers)}
    {@render option('barcode', 'scanBarcode', 'scanBarcodeDescription', scan)}
  </form>
</BottomSheet>

<style>
  form {
    display: grid;
    gap: var(--space-1);
  }

  .option {
    display: grid;
    grid-template-columns: 3rem 1fr;
    align-items: center;
    gap: var(--space-3);
    min-height: 4.25rem;
    padding: var(--space-2);
    border: 0;
    border-radius: var(--radius-m);
    background: none;
    text-align: start;
  }

  .option:active {
    background: var(--track);
  }

  .icon {
    display: grid;
    place-items: center;
    width: 3rem;
    height: 3rem;
    border-radius: var(--radius-m);
    background: var(--accent-tint);
    color: var(--accent);
  }

  .text {
    display: flex;
    flex-direction: column;
  }

  .label {
    font-size: var(--text-l);
    font-weight: 600;
  }

  .description {
    font-size: var(--text-s);
    color: var(--muted);
  }
</style>
