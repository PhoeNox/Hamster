<script lang="ts" generics="T">
  import { onDestroy } from 'svelte';
  import type { Food } from '../domain/foods';
  import type { Recipe } from '../domain/recipes';
  import { amountOf, foodUnits, initialInput } from '../domain/units';
  import { t } from '../i18n/i18n.svelte';
  import AmountField from './AmountField.svelte';
  import type { AmountList } from './amountList.svelte';
  import { liveCatalog } from './catalog.svelte';
  import Finder from './Finder.svelte';
  import Icon from './Icon.svelte';
  import { pageStack, type HostedPage } from './pageStack.svelte';

  // The picker opens as a hosted page on top of the editor, outside its form, so Enter in its search submits nothing
  // and the editor stays mounted underneath.
  let {
    list,
    legend,
    addLabel,
    removeLabel,
  }: {
    list: AmountList<T>;
    legend: string;
    /** The add button's label and the picker's title. */
    addLabel: string;
    removeLabel: string;
  } = $props();

  const stack = pageStack();
  const catalog = liveCatalog();

  let picker: HostedPage | undefined;
  let picked = $state.raw<Food>();
  let pickedInput = $state.raw(initialInput());
  const pickedAmount = $derived(amountOf(pickedInput));

  function pickFood(food: Food) {
    picked = food;
    pickedInput = initialInput();
    closePicker();
  }

  function pickRecipe(recipe: Recipe) {
    const { ofRecipe } = list.kind;
    if (!ofRecipe) throw new Error('Picked a Recipe for a list of Foods');
    list.add(ofRecipe(recipe));
    closePicker();
  }

  function openPicker() {
    picker ??= stack.host(pickerPage);
  }

  function closePicker() {
    picker?.close();
    picker = undefined;
  }

  onDestroy(closePicker);

  function addPicked(food: Food) {
    if (pickedAmount === undefined) throw new Error('Added a Food without a valid amount');
    list.add(list.kind.ofFood(food, pickedAmount));
    picked = undefined;
  }
</script>

{#snippet pickerPage()}
  {#if list.kind.ofRecipe}
    <Finder mode="pickFoodOrRecipe" title={addLabel} onPick={pickFood} onPickRecipe={pickRecipe} onCancel={closePicker} />
  {:else}
    <Finder mode="pickFood" title={addLabel} onPick={pickFood} onCancel={closePicker} />
  {/if}
{/snippet}

{#if catalog.current}
  {@const current = catalog.current}
  <fieldset class="card">
    <legend>{legend}</legend>
    {#each list.rows as row, index (row)}
      {@const { name, units } = list.kind.view(row.item, current)}
      <div class="row">
        <span>{name}</span>
        <AmountField {units} bind:input={row.input} />
        <button type="button" class="remove" aria-label={removeLabel} onclick={() => list.remove(index)}>
          <Icon name="trash" />
        </button>
      </div>
    {/each}

    {#if picked}
      {@const food = picked}
      {@const pickedUnits = foodUnits(food.baseUnit, food.servings)}
      <div class="row">
        <span>{food.name}</span>
        <AmountField units={pickedUnits} bind:input={pickedInput} />
        <button type="button" disabled={pickedAmount === undefined} onclick={() => addPicked(food)}>{t('add')}</button>
      </div>
    {:else}
      <p><button type="button" onclick={openPicker}>{addLabel}</button></p>
    {/if}
  </fieldset>
{/if}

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

  p {
    margin: 0;
  }
</style>
