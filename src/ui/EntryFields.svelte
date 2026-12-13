<script lang="ts">
  import type { Occasion } from '../domain/diary';
  import type { BaseUnit, Serving } from '../domain/foods';
  import type { AmountInput } from '../domain/units';
  import { t } from '../i18n/i18n.svelte';
  import AmountField from './AmountField.svelte';
  import OccasionSelect from './OccasionSelect.svelte';

  let {
    baseUnit,
    servings,
    input = $bindable(),
    time = $bindable(),
    occasion = $bindable(),
  }: { baseUnit: BaseUnit; servings: Serving[]; input: AmountInput; time: string; occasion: Occasion } = $props();
</script>

<div class="amount">
  <AmountField {baseUnit} {servings} bind:input />
</div>

<label>
  {t('time')}
  <input type="datetime-local" bind:value={time} required />
</label>

<OccasionSelect bind:occasion />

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
