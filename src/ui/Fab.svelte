<script lang="ts">
  import Icon from './Icon.svelte';
  import { pageStack } from './pageStack.svelte';

  let { label, onclick }: { label: string; onclick: () => void } = $props();

  const stack = pageStack();
</script>

{#if !stack.covered}
  <button type="button" class="fab" aria-label={label} {onclick}>
    <Icon name="plus" size={28} />
  </button>
{/if}

<style>
  .fab {
    position: fixed;
    inset-inline-end: calc(max(0px, (100% - 40rem) / 2) + var(--space-5));
    bottom: calc(var(--tab-bar-height) + env(safe-area-inset-bottom) + var(--space-4));
    display: grid;
    place-items: center;
    width: var(--fab-size);
    height: var(--fab-size);
    padding: 0;
    border: 0;
    border-radius: var(--radius-pill);
    background: var(--accent);
    color: var(--on-accent);
    box-shadow: 0 var(--space-1) var(--space-3) var(--scrim);
  }
</style>
