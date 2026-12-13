<script lang="ts">
  import type { BaseUnit, Serving } from '../domain/foods';
  import { switchUnit, type AmountInput } from '../domain/units';
  import { formatNumber, t } from '../i18n/i18n.svelte';

  let { baseUnit, servings, input = $bindable() }: { baseUnit: BaseUnit; servings: Serving[]; input: AmountInput } =
    $props();
</script>

<input
  type="number"
  inputmode="decimal"
  min="0"
  step="any"
  bind:value={() => input.quantity, (quantity) => (input = { ...input, quantity })}
  aria-label={t('amount')}
/>
<select bind:value={() => input.unit, (unit) => (input = switchUnit(input, unit))} aria-label={t('unit')}>
  <option value="baseUnit">{baseUnit}</option>
  {#each servings as serving, index (index)}
    <option value={serving}>× {serving.name} ({formatNumber(serving.amount)} {baseUnit})</option>
  {/each}
</select>
