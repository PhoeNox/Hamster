<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Occasion } from '../domain/diary';
  import { t } from '../i18n/i18n.svelte';
  import OccasionSelect from './OccasionSelect.svelte';

  let {
    amount,
    time = $bindable(),
    occasion = $bindable(),
  }: { amount: Snippet; time: string; occasion: Occasion } = $props();
</script>

{@render amount()}

<label>
  {t('time')}
  <input type="datetime-local" bind:value={time} required />
</label>

<OccasionSelect bind:occasion />

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }
</style>
