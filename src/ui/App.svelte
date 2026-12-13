<script lang="ts">
  import { liveQuery } from 'dexie';
  import { startMeal, timeOnDay, type Meal, type Occasion } from '../domain/diary';
  import { readSettings } from '../storage/db';
  import { setLanguage } from '../i18n/i18n.svelte';
  import { onBack } from './backButton';
  import { today } from './clock.svelte';
  import DayView from './DayView.svelte';
  import FoodLogger from './FoodLogger.svelte';
  import Foods from './Foods.svelte';
  import LogSheet, { type LogChoice } from './LogSheet.svelte';
  import MealEditor from './MealEditor.svelte';
  import RecipeLogger from './RecipeLogger.svelte';
  import Recipes from './Recipes.svelte';
  import Settings from './Settings.svelte';
  import TabBar, { type Tab } from './TabBar.svelte';

  const settings = liveQuery(() => readSettings(navigator.languages));
  let tab = $state<Tab>('day');
  let day = $state(today());
  let logSheetOccasion = $state<Occasion>();
  let logging = $state.raw<{ kind: 'food' | 'barcode' | 'recipe'; occasion: Occasion } | { kind: 'meal'; meal: Meal }>();

  $effect(() => {
    if ($settings) setLanguage($settings.language);
  });

  $effect(() => {
    if (tab !== 'day') return onBack(() => select('day'));
  });

  function select(selected: Tab) {
    logging = undefined;
    tab = selected;
  }

  function startLogging(choice: LogChoice | undefined, occasion: Occasion) {
    logSheetOccasion = undefined;
    if (choice === 'meal') {
      const now = new Date();
      const time = timeOnDay(day, now);
      const id = crypto.randomUUID();
      const meal = startMeal(id, time, occasion);
      logging = { kind: 'meal', meal };
    } else if (choice) {
      logging = { kind: choice, occasion };
    }
  }
</script>

{#if $settings}
  {#if logging?.kind === 'food' || logging?.kind === 'barcode'}
    <FoodLogger
      {day}
      trackedNutrients={$settings.trackedNutrients}
      language={$settings.language}
      kind={logging.kind}
      occasion={logging.occasion}
      onDone={() => (logging = undefined)}
    />
  {:else if logging?.kind === 'recipe'}
    <RecipeLogger {day} occasion={logging.occasion} onDone={() => (logging = undefined)} />
  {:else if logging?.kind === 'meal'}
    <MealEditor
      meal={logging.meal}
      isNew
      trackedNutrients={$settings.trackedNutrients}
      language={$settings.language}
      onDone={() => (logging = undefined)}
    />
  {:else if tab === 'day'}
    <DayView
      bind:day
      trackedNutrients={$settings.trackedNutrients}
      language={$settings.language}
      onLog={(occasion) => (logSheetOccasion = occasion)}
    />
  {:else if tab === 'foods'}
    <Foods trackedNutrients={$settings.trackedNutrients} language={$settings.language} />
  {:else if tab === 'recipes'}
    <Recipes trackedNutrients={$settings.trackedNutrients} language={$settings.language} />
  {:else}
    <Settings settings={$settings} />
  {/if}

  <TabBar current={tab} onSelect={select} />

  {#if logSheetOccasion}
    {@const occasion = logSheetOccasion}
    <LogSheet onClose={(choice) => startLogging(choice, occasion)} />
  {/if}
{/if}
