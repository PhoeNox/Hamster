<script lang="ts" module>
  import type { Serving } from '../domain/foods';

  export type AmountRowView = { name: string; baseUnit: string; servings: Serving[] };
</script>

<script lang="ts" generics="Row extends { input: AmountInput }">
  import type { Snippet } from 'svelte';
  import type { Food } from '../domain/foods';
  import type { AmountInput } from '../domain/units';
  import AmountField from './AmountField.svelte';
  import Icon from './Icon.svelte';
  import PickedFood from './PickedFood.svelte';

  let {
    legend,
    rows = $bindable(),
    view,
    removeLabel,
    pickedFood = $bindable(),
    onAdd,
    addButtons,
  }: {
    legend: string;
    rows: Row[];
    view: (row: Row) => AmountRowView;
    removeLabel: string;
    pickedFood: Food | undefined;
    onAdd: (food: Food, amount: number) => void;
    addButtons: Snippet;
  } = $props();

  function add(food: Food, amount: number) {
    onAdd(food, amount);
    pickedFood = undefined;
  }

  function remove(index: number) {
    rows.splice(index, 1);
  }
</script>

<fieldset class="card">
  <legend>{legend}</legend>
  {#each rows as row, index (row)}
    {@const { name, baseUnit, servings } = view(row)}
    <div class="row">
      <span>{name}</span>
      <AmountField {baseUnit} {servings} bind:input={row.input} />
      <button type="button" class="remove" aria-label={removeLabel} onclick={() => remove(index)}>
        <Icon name="trash" />
      </button>
    </div>
  {/each}

  {#if pickedFood}
    {@const food = pickedFood}
    <PickedFood {food} onAdd={(amount) => add(food, amount)} />
  {:else}
    {@render addButtons()}
  {/if}
</fieldset>

<style>
  .row {
    display: grid;
    grid-template-columns: 6rem minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-2);
  }

  span {
    grid-column: 1 / -1;
  }

  .row :global(select) {
    min-width: 0;
  }
</style>
