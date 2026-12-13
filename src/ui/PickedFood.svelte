<script lang="ts">
  import type { Food } from '../domain/foods';
  import { amountOf, initialInput } from '../domain/units';
  import { t } from '../i18n/i18n.svelte';
  import AmountField from './AmountField.svelte';

  let { food, onAdd }: { food: Food; onAdd: (amount: number) => void } = $props();

  let input = $state.raw(initialInput());
  const amount = $derived(amountOf(input));

  function add() {
    if (amount === undefined) throw new Error('Added a Food without a valid amount');
    onAdd(amount);
  }
</script>

<div class="picked">
  <span>{food.name}</span>
  <AmountField units={{ kind: 'food', baseUnit: food.baseUnit, servings: food.servings }} bind:input />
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
