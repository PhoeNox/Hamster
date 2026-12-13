<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../i18n/i18n.svelte';
  import { onBack, warnBeforeUnload } from './backButton';
  import BottomSheet from './BottomSheet.svelte';
  import Icon from './Icon.svelte';

  let {
    title,
    onCancel,
    dirty = false,
    children,
    actions,
    destructive,
  }: {
    title: string;
    onCancel: () => void;
    dirty?: boolean;
    children: Snippet;
    actions?: Snippet;
    destructive?: Snippet;
  } = $props();

  let confirmingDiscard = $state(false);
  let discardSheet = $state<BottomSheet>();

  $effect(() => onBack(cancel));

  $effect(() => {
    if (dirty) return warnBeforeUnload();
  });

  function cancel() {
    if (dirty) confirmingDiscard = true;
    else onCancel();
  }
</script>

<div class="full-screen-page">
  <header>
    <h1>{title}</h1>
    <button type="button" class="close" aria-label={t('cancel')} onclick={cancel}>
      <Icon name="close" />
    </button>
  </header>

  <main>
    {@render children()}

    {#if destructive}
      <div class="danger-zone">
        {@render destructive()}
      </div>
    {/if}
  </main>

  {#if actions}
    <div class="action-bar">
      {@render actions()}
    </div>
  {/if}

  {#if confirmingDiscard}
    <BottomSheet bind:this={discardSheet} title={t('discardChanges')} onClose={() => (confirmingDiscard = false)}>
      <div class="discard-choices">
        <button type="button" class="destructive" onclick={onCancel}>{t('discard')}</button>
        <button type="button" onclick={() => discardSheet?.close()}>{t('keepEditing')}</button>
      </div>
    </BottomSheet>
  {/if}
</div>

<style>
  header {
    position: sticky;
    top: 0;
    z-index: 1;
    margin-top: calc(-1 * env(safe-area-inset-top));
    padding: calc(env(safe-area-inset-top) + var(--space-3)) 0 var(--space-3);
    background: var(--bg);
  }

  h1 {
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  main {
    display: grid;
    gap: var(--space-4);
  }

  .danger-zone {
    display: grid;
    gap: var(--space-2);
    margin-top: var(--space-6);
    padding-top: var(--space-6);
    border-top: 1px solid var(--line);
  }

  /* Stays shorter than the space #app reserves at the bottom for the hidden tab bar. */
  .action-bar {
    position: fixed;
    inset-inline: 0;
    bottom: 0;
    z-index: 1;
    max-width: 40rem;
    margin-inline: auto;
    box-sizing: border-box;
    padding: var(--space-3) var(--space-5) calc(var(--space-3) + env(safe-area-inset-bottom));
    display: flex;
    gap: var(--space-2);
    background: var(--card);
    border-top: 1px solid var(--line);
  }

  .discard-choices {
    display: grid;
    gap: var(--space-2);
  }

  .action-bar :global(.primary) {
    flex: 1;
  }
</style>
