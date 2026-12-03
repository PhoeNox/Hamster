<script module lang="ts">
  import type { BaseUnit, Serving } from '../domain/foods';

  export const baseUnitChoice = -1;

  export function amountOf(quantity: number, servings: Serving[], choice: number): number {
    const factor = choice === baseUnitChoice ? 1 : servings[choice].amount;
    return quantity * factor;
  }
</script>

<script lang="ts">
  import { formatNumber, t } from '../i18n/i18n.svelte';

  let { baseUnit, servings, choice = $bindable() }: { baseUnit: BaseUnit; servings: Serving[]; choice: number } =
    $props();
</script>

<select bind:value={choice} aria-label={t('servings')}>
  <option value={baseUnitChoice}>{baseUnit}</option>
  {#each servings as serving, index (index)}
    <option value={index}>× {serving.name} ({formatNumber(serving.amount)} {baseUnit})</option>
  {/each}
</select>
