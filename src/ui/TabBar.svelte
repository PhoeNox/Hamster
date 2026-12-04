<script module lang="ts">
  export type Tab = 'day' | 'foods' | 'recipes' | 'settings';
</script>

<script lang="ts">
  import type { PlainKey } from '../i18n/messages';
  import { t } from '../i18n/i18n.svelte';
  import Icon, { type IconName } from './Icon.svelte';

  let { current, onSelect, onLog }: { current: Tab; onSelect: (tab: Tab) => void; onLog: () => void } = $props();
</script>

{#snippet tabButton(tab: Tab, label: PlainKey, icon: IconName)}
  <button type="button" class="tab" aria-current={current === tab ? 'page' : undefined} onclick={() => onSelect(tab)}>
    <Icon name={icon} size={24} />
    {t(label)}
  </button>
{/snippet}

<nav aria-label={t('mainNavigation')}>
  {@render tabButton('day', 'day', 'calendar')}
  {@render tabButton('foods', 'foods', 'apple')}
  <button type="button" class="log" aria-label={t('log')} onclick={onLog}>
    <Icon name="plus" size={28} />
  </button>
  {@render tabButton('recipes', 'recipes', 'book')}
  {@render tabButton('settings', 'settings', 'sliders')}
</nav>

<style>
  nav {
    position: fixed;
    inset-inline: 0;
    bottom: 0;
    max-width: 40rem;
    margin-inline: auto;
    box-sizing: border-box;
    padding: var(--space-1) var(--space-half) calc(var(--space-1) + env(safe-area-inset-bottom));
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
    gap: var(--space-half);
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
    margin-block: calc(-1 * var(--space-4)) var(--space-2);
    padding: 0;
    border: 0;
    border-radius: var(--radius-pill);
    background: var(--accent);
    color: var(--on-accent);
    box-shadow: 0 0 0 5px var(--bg);
  }
</style>
