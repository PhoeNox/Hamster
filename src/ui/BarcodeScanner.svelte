<script lang="ts">
  import { scanBarcode } from '../scanner/scanner';
  import { t } from '../i18n/i18n.svelte';
  import FullScreenPage from './FullScreenPage.svelte';

  let { onScan, onCancel }: { onScan: (barcode: string) => void; onCancel: () => void } = $props();

  let dialog: HTMLDialogElement;
  let video: HTMLVideoElement;
  let failed = $state(false);

  $effect(() => {
    dialog.showModal();
  });

  $effect(() => {
    const controller = new AbortController();
    scanBarcode(video, controller.signal).then(onScan, (error) => {
      if (controller.signal.aborted) return;
      console.error(error);
      failed = true;
    });
    return () => controller.abort();
  });

  function cancelOnEscape(event: Event) {
    event.preventDefault();
    onCancel();
  }
</script>

<dialog bind:this={dialog} oncancel={cancelOnEscape}>
  <FullScreenPage title={t('scanBarcode')} {onCancel}>
    <video bind:this={video} muted playsinline></video>
    {#if failed}
      <p class="hint">{t('cameraUnavailable')}</p>
    {/if}
  </FullScreenPage>
</dialog>

<style>
  dialog {
    box-sizing: border-box;
    width: 100%;
    max-width: 40rem;
    height: 100%;
    max-height: none;
    margin: 0 auto;
    padding: env(safe-area-inset-top) var(--space-5) 0;
    border: 0;
    background: var(--bg);
    color: var(--ink);
  }

  dialog::backdrop {
    background: var(--bg);
  }

  video {
    width: 100%;
    border-radius: var(--radius-l);
    background: black;
  }

  .hint {
    margin: 0;
    color: var(--muted);
    text-align: center;
  }
</style>
