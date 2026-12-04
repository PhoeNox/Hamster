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

  const settings = liveQuery(() => readSettings(navigator.languages));
  let view = $state<'day' | 'settings' | 'foods' | 'recipes'>('day');
  let day = $state(today());
  let loggingFood = $state(false);

  $effect(() => {
    if ($settings) setLanguage($settings.language);
  });
</script>

{#if $settings}
  {#if loggingFood}
    <FoodLogger
      trackedNutrients={$settings.trackedNutrients}
      language={$settings.language}
      onDone={() => (loggingFood = false)}
    />
  {:else if view === 'day'}
    <DayView
      bind:day
      trackedNutrients={$settings.trackedNutrients}
      language={$settings.language}
      onLogFood={() => (loggingFood = true)}
      onOpenSettings={() => (view = 'settings')}
      onOpenFoods={() => (view = 'foods')}
      onOpenRecipes={() => (view = 'recipes')}
    />
  {:else if view === 'foods'}
    <Foods trackedNutrients={$settings.trackedNutrients} language={$settings.language} onBack={() => (view = 'day')} />
  {:else if view === 'recipes'}
    <Recipes trackedNutrients={$settings.trackedNutrients} language={$settings.language} onBack={() => (view = 'day')} />
  {:else}
    <Settings settings={$settings} onBack={() => (view = 'day')} />
  {/if}
{/if}
