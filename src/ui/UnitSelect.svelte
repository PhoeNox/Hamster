<script lang="ts">
  import type { BaseUnit, Serving } from '../domain/foods';
  import type { Unit } from '../domain/units';
  import { formatNumber, t } from '../i18n/i18n.svelte';

  let { baseUnit, servings, unit = $bindable() }: { baseUnit: BaseUnit; servings: Serving[]; unit: Unit } = $props();
</script>

<select bind:value={unit} aria-label={t('servings')}>
  <option value="baseUnit">{baseUnit}</option>
  {#each servings as serving, index (index)}
    <option value={serving}>× {serving.name} ({formatNumber(serving.amount)} {baseUnit})</option>
  {/each}
</select>
