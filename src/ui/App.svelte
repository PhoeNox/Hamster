<script lang="ts">
  import type { Occasion } from '../domain/diary';
  import { setLanguage } from '../i18n/i18n.svelte';
  import { browserBackButton } from './backButton';
  import { today } from './clock.svelte';
  import DayView from './DayView.svelte';
  import Foods from './Foods.svelte';
  import LogPage from './LogPage.svelte';
  import { createPageStack, providePageStack } from './pageStack.svelte';
  import Recipes from './Recipes.svelte';
  import Settings from './Settings.svelte';
  import { currentSettings, settingsLoaded } from './settings.svelte';
  import TabBar from './TabBar.svelte';

  const stack = providePageStack(createPageStack(browserBackButton()));
  const tab = $derived(stack.tab);
  let day = $state(today());
  let loggingTo = $state<Occasion>();

  $effect(() => {
    if (settingsLoaded()) setLanguage(currentSettings().language);
  });
</script>

{#if settingsLoaded()}
  {@const settings = currentSettings()}
  <!-- A hosted page hides what lies underneath, which stays mounted and keeps its state. -->
  <div hidden={stack.hosted.length > 0}>
    {#if loggingTo}
      <LogPage {day} occasion={loggingTo} onDone={() => (loggingTo = undefined)} />
    {:else if tab === 'day'}
      <DayView
        bind:day
        trackedNutrients={settings.trackedNutrients}
        onLog={(occasion) => (loggingTo = occasion)}
      />
    {:else if tab === 'foods'}
      <Foods />
    {:else if tab === 'recipes'}
      <Recipes />
    {:else}
      <Settings {settings} />
    {/if}

    {#if !stack.modal}
      <TabBar current={tab} onSelect={stack.switchTab} />
    {/if}
  </div>

  {#each stack.hosted as page, index (page)}
    <div hidden={index < stack.hosted.length - 1}>
      {@render page.content()}
    </div>
  {/each}
{/if}
