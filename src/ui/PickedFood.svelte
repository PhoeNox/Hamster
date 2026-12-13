<script lang="ts">
  import type { Food } from '../domain/foods';
  import { amountOf, inBaseUnit, initialAmount, switchUnit } from '../domain/units';
  import { t } from '../i18n/i18n.svelte';
  import UnitSelect from './UnitSelect.svelte';

  let { food, onAdd }: { food: Food; onAdd: (amount: number) => void } = $props();

  let input = $state.raw(inBaseUnit(initialAmount));
  const amount = $derived(amountOf(input));

  function add() {
    if (amount === undefined) throw new Error('Added a Food without a valid amount');
    onAdd(amount);
  }
</script>

<div class="picked">
  <span>{food.name}</span>
  <input
    type="number"
    inputmode="decimal"
    min="0"
    step="any"
    bind:value={() => input.quantity, (quantity) => (input = { ...input, quantity })}
    aria-label={t('amount')}
  />
  <UnitSelect
    baseUnit={food.baseUnit}
    servings={food.servings}
    bind:unit={() => input.unit, (unit) => (input = switchUnit(input, unit))}
  />
  <button type="button" disabled={amount === undefined} onclick={add}>{t('add')}</button>
</div>

<style>
  .picked {
    display: grid;
    grid-template-columns: 6rem minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-2);
  }

  span {
    grid-column: 1 / -1;
  }

  .picked :global(select) {
    min-width: 0;
  }
</style>
