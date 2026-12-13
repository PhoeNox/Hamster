<script lang="ts">
  import { switchUnit, type AmountInput, type Units } from '../domain/units';
  import { formatNumber, t } from '../i18n/i18n.svelte';

  let { units, input = $bindable() }: { units: Units; input: AmountInput } = $props();
</script>

<input
  type="number"
  inputmode="decimal"
  min="0"
  step="any"
  bind:value={() => input.quantity, (quantity) => (input = { ...input, quantity })}
  aria-label={t('amount')}
/>
{#if units.kind === 'food'}
  {@const { baseUnit, servings } = units}
  <select bind:value={() => input.unit, (unit) => (input = switchUnit(input, unit))} aria-label={t('unit')}>
    <option value="baseUnit">{baseUnit}</option>
    {#each servings as serving, index (index)}
      <option value={serving}>× {serving.name} ({formatNumber(serving.amount)} {baseUnit})</option>
    {/each}
  </select>
{:else}
  <span class="unit">{t('recipeServings')}</span>
{/if}
