<script lang="ts">
  import { liveQuery } from 'dexie';
  import { readSettings } from '../storage/db';
  import { setLanguage } from '../i18n/i18n.svelte';
  import DayView from './DayView.svelte';
  import Settings from './Settings.svelte';

  const settings = liveQuery(() => readSettings(navigator.languages));
  let view = $state<'day' | 'settings'>('day');

  $effect(() => {
    if ($settings) setLanguage($settings.language);
  });
</script>

{#if $settings}
  {#if view === 'day'}
    <DayView onOpenSettings={() => (view = 'settings')} />
  {:else}
    <Settings settings={$settings} onBack={() => (view = 'day')} />
  {/if}
{/if}
