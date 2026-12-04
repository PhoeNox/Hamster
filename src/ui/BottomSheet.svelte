<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../i18n/i18n.svelte';

  let { title, onClose, children }: { title: string; onClose: () => void; children: Snippet } = $props();

  const closingSwipe = 80;
  const titleId = $props.id();

  let dialog: HTMLDialogElement;
  let swipeStart: number | undefined;
  let swipeOffset = $state(0);

  $effect(() => {
    dialog.showModal();
  });

  export function close() {
    dialog.close();
  }

  function closeOnBackdrop(event: MouseEvent) {
    if (event.target === dialog) close();
  }

  function startSwipe(event: PointerEvent) {
    if (event.target instanceof Element && event.target.closest('button')) return;
    swipeStart = event.clientY;
  }

  function moveSwipe(event: PointerEvent) {
    if (swipeStart === undefined) return;
    swipeOffset = Math.max(0, event.clientY - swipeStart);
  }

  function endSwipe() {
    if (swipeOffset > closingSwipe) close();
    swipeStart = undefined;
    swipeOffset = 0;
  }
</script>

<dialog
  bind:this={dialog}
  aria-labelledby={titleId}
  style:translate={swipeOffset ? `0 ${swipeOffset}px` : undefined}
  onclose={onClose}
  onclick={closeOnBackdrop}
  onpointermove={moveSwipe}
  onpointerup={endSwipe}
  onpointercancel={endSwipe}
>
  <div class="sheet">
    <div class="handle" onpointerdown={startSwipe} role="presentation">
      <div class="grabber" aria-hidden="true"></div>
      <header>
        <h2 id={titleId}>{title}</h2>
        <button type="button" class="close" aria-label={t('close')} onclick={close}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </header>
    </div>
    {@render children()}
  </div>
</dialog>

<style>
  dialog {
    inset-block: auto 0;
    width: 100%;
    max-width: 40rem;
    max-height: 90dvh;
    margin-inline: auto;
    box-sizing: border-box;
    padding: 0;
    border: 0;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
    background: var(--card);
    color: var(--ink);
  }

  dialog::backdrop {
    background: var(--scrim);
  }

  @media (prefers-reduced-motion: no-preference) {
    dialog[open] {
      animation: slide-up 0.25s ease-out;
    }

    dialog[open]::backdrop {
      animation: fade-in 0.25s ease-out;
    }
  }

  @keyframes slide-up {
    from {
      translate: 0 100%;
    }
  }

  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }

  .sheet {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-2) var(--space-4) calc(var(--space-6) + env(safe-area-inset-bottom));
  }

  .handle {
    display: flex;
    flex-direction: column;
    touch-action: none;
  }

  .grabber {
    align-self: center;
    width: 2.5rem;
    height: 0.3125rem;
    border-radius: var(--radius-pill);
    background: var(--line);
  }

  header {
    padding: var(--space-1) var(--space-1) var(--space-2);
  }

  h2 {
    margin: 0;
    font-size: var(--text-2xl);
    font-weight: 600;
  }

  .close {
    display: grid;
    place-items: center;
    width: var(--tap-target);
    padding: 0;
    border: 0;
    border-radius: var(--radius-pill);
    background: var(--track);
  }
</style>
