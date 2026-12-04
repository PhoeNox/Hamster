<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../i18n/i18n.svelte';

  let {
    title,
    onCancel,
    children,
    actions,
    destructive,
  }: { title: string; onCancel: () => void; children: Snippet; actions?: Snippet; destructive?: Snippet } = $props();
</script>

<div class="full-screen-page">
  <header>
    <h1>{title}</h1>
    <button type="button" class="cancel" aria-label={t('cancel')} onclick={onCancel}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    </button>
  </header>

  <main>
    {@render children()}

    {#if destructive}
      <div class="destructive">
        {@render destructive()}
      </div>
    {/if}
  </main>

  {#if actions}
    <div class="action-bar">
      {@render actions()}
    </div>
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

  .cancel {
    flex: none;
    display: grid;
    place-items: center;
    width: var(--tap-target);
    padding: 0;
    border: 0;
    border-radius: var(--radius-pill);
    background: var(--track);
  }

  main {
    display: grid;
    gap: var(--space-4);
  }

  .destructive {
    display: grid;
    gap: var(--space-2);
    margin-top: var(--space-6);
    padding-top: var(--space-6);
    border-top: 1px solid var(--line);
  }

  .destructive :global(button) {
    color: var(--warning);
    border-color: var(--warning);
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

  .action-bar :global(.primary) {
    flex: 1;
  }
</style>
