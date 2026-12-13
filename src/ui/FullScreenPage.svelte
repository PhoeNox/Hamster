<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import { t } from '../i18n/i18n.svelte';
  import BottomSheet from './BottomSheet.svelte';
  import DeleteAction from './DeleteAction.svelte';
  import type { EditorSession } from './editorSession.svelte';
  import Icon from './Icon.svelte';
  import { pageStack } from './pageStack.svelte';

  let {
    title,
    onCancel,
    session,
    deleteLabel,
    children,
    actions,
  }: {
    title: string;
    onCancel: () => void;
    /** An editor's session: cancelling asks first while it is dirty, and a saved item offers its delete button. */
    session?: EditorSession;
    deleteLabel?: string;
    children: Snippet;
    actions?: Snippet;
  } = $props();

  let discardSheet = $state<BottomSheet>();

  const page = pageStack().openPage(() => onCancel());
  onDestroy(page.close);

  $effect(() => {
    page.dirty = session?.dirty ?? false;
  });
</script>

<div class="full-screen-page">
  <header>
    <h1>{title}</h1>
    <button type="button" class="close" aria-label={t('cancel')} onclick={page.cancel}>
      <Icon name="close" />
    </button>
  </header>

  <main>
    {@render children()}

    {#if session?.saved && deleteLabel}
      <div class="danger-zone">
        <DeleteAction label={deleteLabel} {session} />
      </div>
    {/if}
  </main>

  {#if actions}
    <div class="action-bar">
      {@render actions()}
    </div>
  {/if}

  {#if page.askingToDiscard}
    <BottomSheet bind:this={discardSheet} title={t('discardChanges')} onClose={page.keepEditing}>
      <div class="discard-choices">
        <button type="button" class="destructive" onclick={page.discard}>{t('discard')}</button>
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

  .discard-choices {
    display: grid;
    gap: var(--space-2);
  }
</style>
