<script lang="ts">
  import { addDays, byOccasion, dayTotals, energyOf, type Entry, type FoodEntry, type Meal, type Occasion } from '../domain/diary';
  import type { NutrientKey, NutrientTotal } from '../domain/nutrients';
  import { watchDay } from '../storage/readModels';
  import { formatNumber, formatNutrient, logLabel, t, tCount } from '../i18n/i18n.svelte';
  import DayHeader from './DayHeader.svelte';
  import EntryEditor from './EntryEditor.svelte';
  import Icon from './Icon.svelte';
  import MealEditor from './MealEditor.svelte';
  import TotalsOverview from './TotalsOverview.svelte';
  import { swipe } from './swipe';

  let {
    day = $bindable(),
    trackedNutrients,
    onLog,
  }: {
    day: string;
    trackedNutrients: NutrientKey[];
    onLog: (occasion: Occasion) => void;
  } = $props();

  let editingFoodEntry = $state.raw<FoodEntry>();
  let editingMeal = $state.raw<Meal>();

  const stored = $derived(watchDay(day));
  const totals = $derived($stored && dayTotals($stored.entries, trackedNutrients));
  const showsEnergy = $derived(trackedNutrients.includes('energy'));

  function open(entry: Entry) {
    if (entry.kind === 'meal') {
      editingMeal = entry;
      return;
    }
    editingFoodEntry = entry;
  }

  function closeEditor() {
    editingMeal = undefined;
    editingFoodEntry = undefined;
  }
</script>

{#snippet energyLabel(energy: NutrientTotal | undefined)}
  {#if energy && energy.state !== 'unknown'}
    <span class="energy"><strong>{formatNutrient('energy', energy.value)}</strong> <span class="muted">kcal</span></span>
  {/if}
{/snippet}

{#if editingMeal}
  <MealEditor meal={editingMeal} onCancel={closeEditor} onDone={closeEditor} />
{:else if editingFoodEntry}
  <EntryEditor entry={editingFoodEntry} onCancel={closeEditor} onDone={closeEditor} />
{:else}
  <DayHeader bind:day />

  <main {@attach swipe((direction) => (day = addDays(day, direction)))}>
    {#if totals && $stored}
      {#key day}
        <TotalsOverview {totals} targets={$stored.targets} />
      {/key}
    {/if}

    {#if $stored}
      {#each byOccasion($stored.entries) as group (group.occasion)}
        {@const headingId = `${group.occasion}-${day}`}
        {@const energy = showsEnergy && group.entries.length > 0 ? energyOf(group.entries) : undefined}
        <section class="occasion" aria-labelledby={headingId}>
          <header>
            <h2 id={headingId}>{t(group.occasion)}</h2>
            {@render energyLabel(energy)}
            <button type="button" class="add" aria-label={logLabel(group.occasion)} onclick={() => onLog(group.occasion)}>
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
                          {#if entry.portions}
                            {tCount('mealFoodCountOne', 'mealFoodCount', entry.portions.length)}
                          {:else}
                            {t('meal')}
                          {/if}
                          {#if entry.servings !== 1}
                            · {tCount('mealServingsOne', 'mealServings', entry.servings)}
                          {/if}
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
