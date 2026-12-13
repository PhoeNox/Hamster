<script lang="ts">
  import { liveQuery } from 'dexie';
  import { addDays, byOccasion, dayTotals, energyOf, type Entry, type FoodEntry, type Meal, type Occasion } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { targetsOn } from '../domain/targets';
  import { readDailyTargets, readEntriesOfDay, readFood } from '../storage/db';
  import type { PlainKey } from '../i18n/messages';
  import { formatNumber, t, tCount } from '../i18n/i18n.svelte';
  import DayHeader from './DayHeader.svelte';
  import FoodEntrySheet from './FoodEntrySheet.svelte';
  import Icon from './Icon.svelte';
  import MealEditor from './MealEditor.svelte';
  import MealSheet from './MealSheet.svelte';
  import TotalsOverview from './TotalsOverview.svelte';
  import { swipe } from './swipe';

  let {
    day = $bindable(),
    trackedNutrients,
    language,
    onLog,
  }: {
    day: string;
    trackedNutrients: NutrientKey[];
    language: Language;
    onLog: (occasion: Occasion) => void;
  } = $props();

  const logLabels: Record<Occasion, PlainKey> = {
    breakfast: 'logToBreakfast',
    lunch: 'logToLunch',
    dinner: 'logToDinner',
    snacks: 'logToSnacks',
  };

  let selected = $state.raw<{ kind: 'food'; entry: FoodEntry; servings: Serving[] } | { kind: 'meal'; meal: Meal }>();
  let editingMeal = $state.raw<Meal>();

  const entries = $derived.by(() => {
    const currentDay = day;
    return liveQuery(() => readEntriesOfDay(currentDay));
  });
  const totals = $derived($entries && dayTotals($entries, trackedNutrients));
  const allTargets = liveQuery(() => readDailyTargets());
  const targets = $derived(targetsOn(day, $allTargets ?? []));
  const showsEnergy = $derived(trackedNutrients.includes('energy'));

  async function open(entry: Entry) {
    if (entry.kind === 'meal') {
      selected = { kind: 'meal', meal: entry };
      return;
    }
    const food = await readFood(entry.portion.foodId);
    selected = { kind: 'food', entry, servings: food?.servings ?? [] };
  }

  function closeMealSheet(meal: Meal, editMeal: boolean) {
    selected = undefined;
    if (editMeal) editingMeal = meal;
  }
</script>

{#snippet energyLabel(energy: number | undefined)}
  {#if energy !== undefined}
    <span class="energy"><strong>{formatNumber(energy)}</strong> <span class="muted">kcal</span></span>
  {/if}
{/snippet}

{#if editingMeal}
  <MealEditor meal={editingMeal} isNew={false} {trackedNutrients} {language} onDone={() => (editingMeal = undefined)} />
{:else}
  <DayHeader bind:day />

  <main {@attach swipe((direction) => (day = addDays(day, direction)))}>
    {#if totals}
      {#key day}
        <TotalsOverview {totals} {trackedNutrients} {targets} />
      {/key}
    {/if}

    {#if $entries}
      {#each byOccasion($entries) as group (group.occasion)}
        {@const headingId = `${group.occasion}-${day}`}
        {@const energy = showsEnergy ? energyOf(group.entries) : undefined}
        <section class="occasion" aria-labelledby={headingId}>
          <header>
            <h2 id={headingId}>{t(group.occasion)}</h2>
            {@render energyLabel(energy)}
            <button type="button" class="add" aria-label={t(logLabels[group.occasion])} onclick={() => onLog(group.occasion)}>
              <Icon name="plus" />
            </button>
          </header>
          {#if group.entries.length}
            <ul class="rows">
              {#each group.entries as entry (entry.id)}
                {@const ofEntry = [entry]}
                {@const entryEnergy = showsEnergy ? energyOf(ofEntry) : undefined}
                <li>
                  <button type="button" onclick={() => open(entry)}>
                    <span class="what">
                      <span>{entry.kind === 'food' ? entry.portion.name : entry.name}</span>
                      <span class="muted amount">
                        {#if entry.kind === 'food'}
                          {formatNumber(entry.portion.amount)} {entry.portion.baseUnit}
                        {:else}
                          <Icon name="layers" size={14} />
                          {tCount('mealFoodCountOne', 'mealFoodCount', entry.portions.length)}
                        {/if}
                      </span>
                    </span>
                    {@render energyLabel(entryEnergy)}
                  </button>
                </li>
              {/each}
            </ul>
          {/if}
        </section>
      {/each}
    {/if}
  </main>

  {#if selected?.kind === 'food'}
    <FoodEntrySheet
      entry={selected.entry}
      servings={selected.servings}
      {trackedNutrients}
      onClose={() => (selected = undefined)}
    />
  {:else if selected?.kind === 'meal'}
    {@const meal = selected.meal}
    <MealSheet {meal} {trackedNutrients} onClose={(editMeal) => closeMealSheet(meal, editMeal)} />
  {/if}
{/if}

<style>
  .occasion {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .occasion + .occasion {
    margin-top: var(--space-5);
  }

  header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  h2 {
    flex: 1;
    margin: 0;
  }

  .what {
    display: flex;
    flex-direction: column;
  }

  .amount {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--text-s);
  }

  .energy {
    font-size: var(--text-m);
    white-space: nowrap;
  }

  strong {
    font-weight: 600;
  }

  .muted {
    color: var(--muted);
  }
</style>
