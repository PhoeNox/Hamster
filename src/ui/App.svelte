<script lang="ts">
  import { liveQuery } from 'dexie';
  import { readSettings } from '../storage/db';
  import { setLanguage } from '../i18n/i18n.svelte';
  import { today } from './clock';
  import DayView from './DayView.svelte';
  import FoodLogger from './FoodLogger.svelte';
  import Foods from './Foods.svelte';
  import Recipes from './Recipes.svelte';
  import Settings from './Settings.svelte';
  import TabBar, { type Tab } from './TabBar.svelte';

  const settings = liveQuery(() => readSettings(navigator.languages));
  let tab = $state<Tab>('day');
  let day = $state(today());
  let loggingFood = $state(false);

  $effect(() => {
    if ($settings) setLanguage($settings.language);
  });

  function select(selected: Tab) {
    loggingFood = false;
    tab = selected;
  }
</script>

{#if $settings}
  {#if loggingFood}
    <FoodLogger
      {day}
      trackedNutrients={$settings.trackedNutrients}
      language={$settings.language}
      onDone={() => (loggingFood = false)}
    />
  {:else if tab === 'day'}
    <DayView
      bind:day
      trackedNutrients={$settings.trackedNutrients}
      language={$settings.language}
      onLogFood={() => (loggingFood = true)}
    />
  {:else if tab === 'foods'}
    <Foods trackedNutrients={$settings.trackedNutrients} language={$settings.language} />
  {:else if tab === 'recipes'}
    <Recipes trackedNutrients={$settings.trackedNutrients} language={$settings.language} />
  {:else}
    <Settings settings={$settings} />
  {/if}

  <TabBar current={tab} onSelect={select} onLog={() => (loggingFood = true)} />
{/if}
