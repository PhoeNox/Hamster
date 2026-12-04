<script module lang="ts">
  export type Tab = 'day' | 'foods' | 'recipes' | 'settings';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { MessageKey } from '../i18n/messages';
  import { t } from '../i18n/i18n.svelte';

  let { current, onSelect, onLog }: { current: Tab; onSelect: (tab: Tab) => void; onLog: () => void } = $props();
</script>

{#snippet tabButton(tab: Tab, label: MessageKey, icon: Snippet)}
  <button type="button" class="tab" aria-current={current === tab ? 'page' : undefined} onclick={() => onSelect(tab)}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {@render icon()}
    </svg>
    {t(label)}
  </button>
{/snippet}

{#snippet calendar()}
  <rect width="18" height="18" x="3" y="4" rx="2" />
  <path d="M16 2v4M8 2v4M3 10h18" />
{/snippet}

{#snippet apple()}
  <path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z" />
  <path d="M10 2c1 .5 2 2 2 5" />
{/snippet}

{#snippet book()}
  <path d="M12 7v14" />
  <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
{/snippet}

{#snippet sliders()}
  <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" />
{/snippet}

<nav aria-label={t('mainNavigation')}>
  {@render tabButton('day', 'day', calendar)}
  {@render tabButton('foods', 'foods', apple)}
  <button type="button" class="log" aria-label={t('log')} onclick={onLog}>
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
      <path d="M5 12h14M12 5v14" />
    </svg>
  </button>
  {@render tabButton('recipes', 'recipes', book)}
  {@render tabButton('settings', 'settings', sliders)}
</nav>

<style>
  nav {
    position: fixed;
    inset-inline: 0;
    bottom: 0;
    max-width: 40rem;
    margin-inline: auto;
    box-sizing: border-box;
    padding: var(--space-1) 2px calc(var(--space-1) + env(safe-area-inset-bottom));
    display: grid;
    grid-template-columns: 1fr 1fr 4.25rem 1fr 1fr;
    align-items: end;
    background: var(--card);
    border-top: 1px solid var(--line);
  }

  :global(body:has(.full-screen-page)) nav {
    display: none;
  }

  .tab {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 3.25rem;
    padding: 0;
    border: 0;
    background: none;
    font-size: var(--text-xs);
    white-space: nowrap;
    color: var(--muted);
  }

  .tab[aria-current='page'] {
    color: var(--accent);
    font-weight: 600;
  }

  .log {
    justify-self: center;
    display: grid;
    place-items: center;
    width: 3.75rem;
    height: 3.75rem;
    margin-block: -1rem 0.375rem;
    padding: 0;
    border: 0;
    border-radius: var(--radius-pill);
    background: var(--accent);
    color: var(--on-accent);
    box-shadow: 0 0 0 5px var(--bg);
  }
</style>
