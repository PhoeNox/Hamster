<script lang="ts">
  import type { Occasion } from '../domain/diary';
  import type { BaseUnit, Serving } from '../domain/foods';
  import { switchUnit, type AmountInput } from '../domain/units';
  import { t } from '../i18n/i18n.svelte';
  import OccasionSelect from './OccasionSelect.svelte';
  import UnitSelect from './UnitSelect.svelte';

  let {
    baseUnit,
    servings,
    input = $bindable(),
    time = $bindable(),
    occasion = $bindable(),
  }: { baseUnit: BaseUnit; servings: Serving[]; input: AmountInput; time: string; occasion: Occasion } = $props();
</script>

<div class="amount">
  <input
    type="number"
    inputmode="decimal"
    min="0"
    step="any"
    bind:value={() => input.quantity, (quantity) => (input = { ...input, quantity })}
    required
    aria-label={t('amount')}
  />
  <UnitSelect {baseUnit} {servings} bind:unit={() => input.unit, (unit) => (input = switchUnit(input, unit))} />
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
