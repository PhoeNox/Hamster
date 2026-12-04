<script module lang="ts">
  export type LogChoice = 'food' | 'recipe' | 'meal' | 'barcode';
</script>

<script lang="ts">
  import type { MessageKey } from '../i18n/messages';
  import { t } from '../i18n/i18n.svelte';
  import BottomSheet from './BottomSheet.svelte';
  import Icon, { type IconName } from './Icon.svelte';

  let { onClose }: { onClose: (choice: LogChoice | undefined) => void } = $props();

  let chosen: LogChoice | undefined;
</script>

{#snippet option(choice: LogChoice, label: MessageKey, description: MessageKey, icon: IconName)}
  <button type="submit" class="option" onclick={() => (chosen = choice)}>
    <span class="icon">
      <Icon name={icon} size={24} />
    </span>
    <span class="text">
      <span class="label">{t(label)}</span>
      <span class="description">{t(description)}</span>
    </span>
  </button>
{/snippet}

<BottomSheet title={t('log')} onClose={() => onClose(chosen)}>
  <form method="dialog">
    {@render option('food', 'logFood', 'logFoodDescription', 'apple')}
    {@render option('recipe', 'logRecipe', 'logRecipeDescription', 'book')}
    {@render option('meal', 'newMeal', 'newMealDescription', 'layers')}
    {@render option('barcode', 'scanBarcode', 'scanBarcodeDescription', 'scan')}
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
