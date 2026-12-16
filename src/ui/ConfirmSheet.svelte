<script lang="ts">
  import { t } from '../i18n/i18n.svelte';
  import BottomSheet from './BottomSheet.svelte';

  let {
    title,
    confirmLabel,
    onConfirm,
    onKeepEditing,
  }: {
    title: string;
    confirmLabel: string;
    onConfirm: (event: MouseEvent) => void;
    /** Called once the sheet has closed without a confirmation. */
    onKeepEditing: () => void;
  } = $props();

  let sheet = $state<BottomSheet>();
</script>

<BottomSheet bind:this={sheet} {title} onClose={onKeepEditing}>
  <div>
    <button type="button" class="destructive" onclick={onConfirm}>{confirmLabel}</button>
    <button type="button" onclick={() => sheet?.close()}>{t('keepEditing')}</button>
  </div>
</BottomSheet>

<style>
  div {
    display: grid;
    gap: var(--space-2);
  }
</style>
