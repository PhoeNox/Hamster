<script lang="ts">
  import type { BaseUnit, Serving } from '../domain/foods';
  import { t } from '../i18n/i18n.svelte';
  import ServingSelect from './ServingSelect.svelte';

  let {
    baseUnit,
    servings,
    quantity = $bindable(),
    choice = $bindable(),
    time = $bindable(),
  }: { baseUnit: BaseUnit; servings: Serving[]; quantity: number; choice: number; time: string } = $props();
</script>

<div class="amount">
  <input
    type="number"
    inputmode="decimal"
    min="0"
    step="any"
    bind:value={quantity}
    required
    aria-label={t('amount')}
  />
  <ServingSelect {baseUnit} {servings} bind:choice />
</div>

<label>
  {t('time')}
  <input type="datetime-local" bind:value={time} required />
</label>

<style>
  .amount {
    display: grid;
    grid-template-columns: 7rem 1fr;
    gap: var(--space-2);
  }

  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }
</style>
