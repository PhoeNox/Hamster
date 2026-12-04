<script lang="ts">
  import { liveQuery } from 'dexie';
  import { addDays, dayTotals, entryEnergy, type Entry, type FoodEntry, type Meal } from '../domain/diary';
  import type { Serving } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { targetsOn } from '../domain/targets';
  import { readDailyTargets, readEntriesOfDay, readFood } from '../storage/db';
  import { formatNumber, t, tCount } from '../i18n/i18n.svelte';
  import DayHeader from './DayHeader.svelte';
  import FoodEntrySheet from './FoodEntrySheet.svelte';
  import MealEditor from './MealEditor.svelte';
  import MealSheet from './MealSheet.svelte';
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

{#snippet mealIcon()}
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
    <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
    <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
  </svg>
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
      {#if $entries.length === 0}
        <section class="empty">
          <svg width="112" height="112" viewBox="60 60 392 392" aria-hidden="true">
            <circle cx="172" cy="150" r="50" fill="#d9a05b" />
            <circle cx="340" cy="150" r="50" fill="#d9a05b" />
            <circle cx="174" cy="153" r="27" fill="#e9b3a2" />
            <circle cx="338" cy="153" r="27" fill="#e9b3a2" />
            <ellipse cx="256" cy="268" rx="138" ry="128" fill="#d9a05b" />
            <circle cx="168" cy="318" r="80" fill="#e8bd7f" />
            <circle cx="344" cy="318" r="80" fill="#e8bd7f" />
            <ellipse cx="256" cy="322" rx="70" ry="56" fill="#f4f1e8" />
            <circle cx="212" cy="244" r="15" fill="#2a1f17" />
            <circle cx="300" cy="244" r="15" fill="#2a1f17" />
            <circle cx="217" cy="239" r="5" fill="#fff" />
            <circle cx="305" cy="239" r="5" fill="#fff" />
            <ellipse cx="256" cy="292" rx="13" ry="9" fill="#c9776b" />
            <path d="M256 301v14M256 315q-12 12-26 4M256 315q12 12 26 4" fill="none" stroke="#2a1f17" stroke-width="6" stroke-linecap="round" />
            <ellipse cx="256" cy="388" rx="21" ry="32" fill="#3b3029" />
            <ellipse cx="256" cy="386" rx="6" ry="24" fill="#f4f1e8" opacity=".55" />
            <circle cx="227" cy="400" r="18" fill="#e9b3a2" />
            <circle cx="285" cy="400" r="18" fill="#e9b3a2" />
          </svg>
          <p class="empty-title">{t('noEntries')}</p>
          <p class="muted">{t('logHint')}</p>
        </section>
      {:else}
        {@const headingId = `entries-${day}`}
        <section class="entries" aria-labelledby={headingId}>
          <h2 id={headingId}>{tCount('entryCountOne', 'entryCount', $entries.length)}</h2>
          <ul>
            {#each $entries as entry (entry.id)}
              {@const energy = showsEnergy ? entryEnergy(entry) : undefined}
              <li>
                <button type="button" class="row" onclick={() => open(entry)}>
                  <span class="what">
                    <span>{entry.kind === 'food' ? entry.portion.name : entry.name}</span>
                    <span class="muted amount">
                      {#if entry.kind === 'food'}
                        {formatNumber(entry.portion.amount)} {entry.portion.baseUnit}
                      {:else}
                        {@render mealIcon()}
                        {tCount('mealFoodCountOne', 'mealFoodCount', entry.portions.length)}
                      {/if}
                    </span>
                  </span>
                  {#if energy !== undefined}
                    <span class="energy"><strong>{formatNumber(energy)}</strong> <span class="muted">kcal</span></span>
                  {/if}
                </button>
              </li>
            {/each}
          </ul>
        </section>
      {/if}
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
  .entries {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  h2 {
    margin: 0;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    border-radius: var(--radius-l);
    background: var(--card);
    overflow: hidden;
  }

  li + li {
    border-top: 1px solid var(--line);
  }

  .row {
    width: 100%;
    min-height: 3.75rem;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-4);
    border: 0;
    border-radius: 0;
    background: transparent;
    text-align: start;
  }

  .row:active {
    background: var(--track);
  }

  .row:focus-visible {
    outline-offset: -2px;
  }

  .what {
    display: flex;
    flex-direction: column;
  }

  .amount {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    font-size: var(--text-s);
  }

  .energy {
    font-size: 0.9375rem;
    white-space: nowrap;
  }

  strong {
    font-weight: 600;
  }

  .muted {
    color: var(--muted);
  }

  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-2) var(--space-6) 0;
    text-align: center;
  }

  .empty p {
    margin: 0;
  }

  .empty-title {
    margin-top: var(--space-2) !important;
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 560;
  }
</style>
