<script lang="ts">
  import { scanBarcode } from '../scanner/scanner';
  import { t } from '../i18n/i18n.svelte';

  let { onScan, onCancel }: { onScan: (barcode: string) => void; onCancel: () => void } = $props();

  let video: HTMLVideoElement;
  let failed = $state(false);

  $effect(() => {
    const controller = new AbortController();
    scanBarcode(video, controller.signal).then(onScan, (error) => {
      if (controller.signal.aborted) return;
      console.error(error);
      failed = true;
    });
    return () => controller.abort();
  });
</script>

<div class="scanner">
  <video bind:this={video} muted playsinline></video>
  {#if failed}
    <p class="hint">{t('cameraUnavailable')}</p>
  {/if}
  <button type="button" onclick={onCancel}>{t('cancel')}</button>
</div>

<style>
  .scanner {
    display: grid;
    gap: 0.5rem;
    justify-items: center;
  }

  video {
    width: 100%;
    border-radius: 0.5rem;
    background: black;
  }

  .hint {
    color: var(--muted);
  }
</style>
