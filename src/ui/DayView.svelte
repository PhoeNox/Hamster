<script lang="ts">
  import { liveQuery } from 'dexie';
  import { addDays, clockTimeOf, dayTotals, portionTotals, type FoodEntry, type Meal } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { targetsOn } from '../domain/targets';
  import { readDailyTargets, readEntriesOfDay, readFood } from '../storage/db';
  import { formatNumber, t } from '../i18n/i18n.svelte';
  import DayHeader from './DayHeader.svelte';
  import EntryEditor from './EntryEditor.svelte';
  import MealEditor from './MealEditor.svelte';
  import NutrientTotals from './NutrientTotals.svelte';
  import TotalsOverview from './TotalsOverview.svelte';
  import { swipe } from './swipe';

  let {
    day = $bindable(),
    trackedNutrients,
    language,
  }: {
    day: string;
    trackedNutrients: NutrientKey[];
    language: Language;
  } = $props();

  let editing = $state.raw<{ entry: FoodEntry; servings: Serving[]; isNew: boolean }>();
  let editingMeal = $state.raw<{ meal: Meal; isNew: boolean }>();

  const entries = $derived.by(() => {
    const currentDay = day;
    return liveQuery(() => readEntriesOfDay(currentDay));
  });
  const totals = $derived($entries && dayTotals($entries, trackedNutrients));
  const allTargets = liveQuery(() => readDailyTargets());
  const targets = $derived(targetsOn(day, $allTargets ?? []));

  async function editEntry(entry: FoodEntry) {
    const food = await readFood(entry.portion.foodId);
    editing = { entry, servings: food?.servings ?? [], isNew: false };
  }
</script>

{#if editing}
  <EntryEditor {...editing} onDone={() => (editing = undefined)} />
{:else if editingMeal}
  <MealEditor {...editingMeal} {trackedNutrients} {language} onDone={() => (editingMeal = undefined)} />
{:else}
  <DayHeader bind:day />

  <main {@attach swipe((direction) => (day = addDays(day, direction)))}>
    {#if totals}
      {#key day}
        <TotalsOverview {totals} {trackedNutrients} {targets} />
      {/key}
    {/if}

    {#if $entries}
      {#if $entries.length === 0}
        <p class="empty">{t('noEntries')}</p>
      {:else}
        <ul class="entries">
          {#each $entries as entry (entry.id)}
            <li>
              {#if entry.kind === 'food'}
                <button type="button" class="row" onclick={() => editEntry(entry)}>
                  <span class="muted">{clockTimeOf(entry.time)}</span>
                  <span>{entry.portion.name}</span>
                  <span class="muted">{formatNumber(entry.portion.amount)} {entry.portion.baseUnit}</span>
                </button>
              {:else}
                {@const mealTotals = portionTotals(entry.portions, trackedNutrients)}
                <details>
                  <summary class="row">
                    <span class="muted">{clockTimeOf(entry.time)}</span>
                    <span>{entry.name}</span>
                    <NutrientTotals totals={mealTotals} {trackedNutrients} missingLabel={t('foodsWithoutValue')} />
                  </summary>
                  <ul class="portions">
                    {#each entry.portions as portion, index (index)}
                      <li>
                        <span>{portion.name}</span>
                        <span class="muted">{formatNumber(portion.amount)} {portion.baseUnit}</span>
                      </li>
                    {/each}
                  </ul>
                  <button type="button" onclick={() => (editingMeal = { meal: entry, isNew: false })}>{t('editMeal')}</button>
                </details>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    {/if}
  </main>
{/if}

<style>
  .entries {
    list-style: none;
    padding: 0;
    display: grid;
    gap: 0.5rem;
  }

  .row {
    width: 100%;
    box-sizing: border-box;
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.75rem;
    text-align: start;
  }

  details {
    border: 1px solid var(--accent);
    border-radius: 0.5rem;
  }

  summary {
    padding: 0.4rem 0.8rem;
    cursor: pointer;
    list-style: none;
  }

  details > :not(summary) {
    margin: 0 0.8rem 0.6rem;
  }

  .portions {
    list-style: none;
    padding: 0;
  }

  .portions li {
    display: flex;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .muted,
  .empty {
    color: var(--muted);
  }

  .empty {
    text-align: center;
  }
</style>
