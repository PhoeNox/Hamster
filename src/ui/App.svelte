<script lang="ts">
  import { liveQuery } from 'dexie';
  import type { Occasion } from '../domain/diary';
  import { readSettings } from '../storage/db';
  import { setLanguage } from '../i18n/i18n.svelte';
  import { onBack } from './backButton';
  import { today } from './clock.svelte';
  import DayView from './DayView.svelte';
  import Foods from './Foods.svelte';
  import LogPage from './LogPage.svelte';
  import Recipes from './Recipes.svelte';
  import Settings from './Settings.svelte';
  import { startTrail, stepBack, switchTab } from './tabTrail';
  import TabBar, { type Tab } from './TabBar.svelte';

  const settings = liveQuery(() => readSettings(navigator.languages));
  let trail = $state.raw(startTrail('day'));
  const tab = $derived(trail.current);
  let day = $state(today());
  let loggingTo = $state<Occasion>();

  $effect(() => {
    if ($settings) setLanguage($settings.language);
  });

  $effect(() => {
    const back = stepBack(trail);
    if (back) return onBack(() => (trail = back));
  });

  function select(selected: Tab) {
    loggingTo = undefined;
    trail = switchTab(trail, selected);
  }
</script>

{#if $settings}
  {#if loggingTo}
    <LogPage
      {day}
      occasion={loggingTo}
      trackedNutrients={$settings.trackedNutrients}
      language={$settings.language}
      onDone={() => (loggingTo = undefined)}
    />
  {:else if tab === 'day'}
    <DayView
      bind:day
      trackedNutrients={$settings.trackedNutrients}
      language={$settings.language}
      onLog={(occasion) => (loggingTo = occasion)}
    />
  {:else if tab === 'foods'}
    <Foods trackedNutrients={$settings.trackedNutrients} language={$settings.language} />
  {:else if tab === 'recipes'}
    <Recipes trackedNutrients={$settings.trackedNutrients} language={$settings.language} />
  {:else}
    <Settings settings={$settings} />
  {/if}

  <TabBar current={tab} onSelect={select} />
{/if}
