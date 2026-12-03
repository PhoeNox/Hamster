<script lang="ts">
  import type { Food } from '../domain/foods';
  import { t } from '../i18n/i18n.svelte';
  import ServingSelect, { amountOf, baseUnitChoice } from './ServingSelect.svelte';

  let { food, onAdd }: { food: Food; onAdd: (amount: number) => void } = $props();

  let quantity = $state(100);
  let choice = $state(baseUnitChoice);

  function add() {
    const amount = amountOf(quantity, food.servings, choice);
    onAdd(amount);
  }
</script>

<div class="picked">
  <span>{food.name}</span>
  <input type="number" min="0" step="any" bind:value={quantity} aria-label={t('amount')} />
  <ServingSelect baseUnit={food.baseUnit} servings={food.servings} bind:choice />
  <button type="button" onclick={add}>{t('add')}</button>
</div>

<style>
  .picked {
    display: grid;
    grid-template-columns: 1fr 6rem auto auto;
    align-items: center;
    gap: 0.5rem;
  }
</style>
