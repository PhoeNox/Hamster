<script lang="ts">
  import type { EnteredValues } from '../domain/foods';
  import { nutrientCatalog } from '../domain/nutrients';
  import { nutrientName, t } from '../i18n/i18n.svelte';
  import { currentSettings } from './settings.svelte';

  let { entered = $bindable() }: { entered: EnteredValues } = $props();

  const trackedNutrients = $derived(currentSettings().trackedNutrients);
</script>

{#each trackedNutrients as key (key)}
  <label>
    {nutrientName(key)} ({nutrientCatalog[key].unit})
    <input
      type="number"
      inputmode="decimal"
      min="0"
      step="any"
      bind:value={entered[key]}
      placeholder={t('unknownValue')}
    />
  </label>
{/each}

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }

  label:has(input:placeholder-shown) {
    color: var(--warning);
  }

  input {
    width: 7rem;
  }

  input:placeholder-shown {
    border-color: var(--warning);
    border-style: dashed;
  }
</style>
