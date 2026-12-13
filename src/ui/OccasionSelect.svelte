<script module lang="ts">
  import type { Occasion } from '../domain/diary';
  import type { PlainKey } from '../i18n/messages';

  export const occasionLabels: Record<Occasion, PlainKey> = {
    breakfast: 'breakfast',
    lunch: 'lunch',
    dinner: 'dinner',
    snacks: 'snacks',
  };
</script>

<script lang="ts">
  import { occasions } from '../domain/diary';
  import { t } from '../i18n/i18n.svelte';

  let { occasion = $bindable() }: { occasion: Occasion } = $props();
</script>

<label>
  {t('occasion')}
  <select bind:value={occasion}>
    {#each occasions as choice (choice)}
      <option value={choice}>{t(occasionLabels[choice])}</option>
    {/each}
  </select>
</label>

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }
</style>
