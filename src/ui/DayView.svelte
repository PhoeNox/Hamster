<script lang="ts">
  import { liveQuery } from 'dexie';
  import { addDays, dayOf, dayTotals, logFood, timeOf, type Entry } from '../domain/diary';
  import type { Food, Serving } from '../domain/foods';
  import { nutrientCatalog, type NutrientKey } from '../domain/nutrients';
  import { targetStatus, targetsOn } from '../domain/targets';
  import { readDailyTargets, readEntriesOfDay, readFood } from '../storage/db';
  import { formatDay, formatNumber, nutrientName, t } from '../i18n/i18n.svelte';
  import EntryEditor from './EntryEditor.svelte';
  import FoodSearch from './FoodSearch.svelte';

  let {
    trackedNutrients,
    onOpenSettings,
    onOpenFoods,
    onOpenRecipes,
  }: {
    trackedNutrients: NutrientKey[];
    onOpenSettings: () => void;
    onOpenFoods: () => void;
    onOpenRecipes: () => void;
  } = $props();

  const today = dayOf(new Date());
  let day = $state(today);
  let picking = $state(false);
  let editing = $state.raw<{ entry: Entry; servings: Serving[]; isNew: boolean }>();

  const entries = $derived.by(() => {
    const currentDay = day;
    return liveQuery(() => readEntriesOfDay(currentDay));
  });
  const totals = $derived($entries && dayTotals($entries, trackedNutrients));
  const allTargets = liveQuery(() => readDailyTargets());
  const targets = $derived(targetsOn(day, $allTargets ?? []));

  function startEntry(food: Food) {
    const now = new Date();
    const time = timeOf(now);
    const entry = logFood(food, 100, time);
    picking = false;
    editing = { entry, servings: food.servings, isNew: true };
  }

  async function editEntry(entry: Entry) {
    const food = await readFood(entry.portion.foodId);
    editing = { entry, servings: food?.servings ?? [], isNew: false };
  }
</script>

{#if editing}
  <EntryEditor {...editing} onDone={() => (editing = undefined)} />
{:else if picking}
  <header>
    <h1>{t('logFood')}</h1>
    <button type="button" onclick={() => (picking = false)}>{t('cancel')}</button>
  </header>
  <main>
    <FoodSearch {trackedNutrients} onPick={startEntry} />
  </main>
{:else}
  <header>
    <h1>{t('appTitle')}</h1>
    <div class="actions">
      <button type="button" onclick={onOpenFoods}>{t('foods')}</button>
      <button type="button" onclick={onOpenRecipes}>{t('recipes')}</button>
      <button type="button" onclick={onOpenSettings}>{t('settings')}</button>
    </div>
  </header>

  <nav class="day-pager">
    <button type="button" aria-label={t('previousDay')} onclick={() => (day = addDays(day, -1))}>‹</button>
    <div class="day">
      <h2>{formatDay(day)}</h2>
      {#if day !== today}
        <button type="button" class="link" onclick={() => (day = today)}>{t('today')}</button>
      {/if}
    </div>
    <button type="button" aria-label={t('nextDay')} onclick={() => (day = addDays(day, 1))}>›</button>
  </nav>

  <main>
    <p><button type="button" onclick={() => (picking = true)}>{t('logFood')}</button></p>

    {#if $entries}
      {#if $entries.length === 0}
        <p class="empty">{t('noEntries')}</p>
      {:else}
        <ul class="entries">
          {#each $entries as entry (entry.id)}
            <li>
              <button type="button" onclick={() => editEntry(entry)}>
                <span class="muted">{entry.time.slice(11)}</span>
                <span>{entry.portion.name}</span>
                <span class="muted">{formatNumber(entry.portion.amount)} {entry.portion.baseUnit}</span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    {/if}

    {#if totals}
      <h3>{t('totals')}</h3>
      <dl>
        {#each trackedNutrients as key (key)}
          {@const total = totals.total[key] ?? 0}
          {@const target = targets[key]}
          <dt>{nutrientName(key)}</dt>
          <dd>
            {formatNumber(total)} {nutrientCatalog[key].unit}
            {#if target}
              {@const status = targetStatus(total, target)}
              <span class="target {status}">
                {#if target.min === undefined}
                  ≤ {formatNumber(target.max ?? 0)}
                {:else if target.max === undefined}
                  ≥ {formatNumber(target.min)}
                {:else}
                  {formatNumber(target.min)}–{formatNumber(target.max)}
                {/if}
                {nutrientCatalog[key].unit} · {t(status)}
              </span>
            {/if}
            {#if totals.missing[key]}
              <span class="incomplete">{t('incomplete')} ({t('entriesWithoutValue')}: {totals.missing[key]})</span>
            {/if}
          </dd>
        {/each}
      </dl>
    {/if}
  </main>
{/if}

<style>
  .actions {
    display: flex;
    gap: 0.5rem;
  }

  .day-pager {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 0.5rem;
  }

  .day-pager > button {
    font-size: 1.5rem;
    min-width: 3rem;
  }

  .day {
    text-align: center;
  }

  h2 {
    font-size: 1.1rem;
    margin: 0;
  }

  h3 {
    font-size: 1rem;
  }

  .entries {
    list-style: none;
    padding: 0;
    display: grid;
    gap: 0.5rem;
  }

  .entries button {
    width: 100%;
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.75rem;
    text-align: start;
  }

  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.25rem 1rem;
  }

  dd {
    margin: 0;
    text-align: end;
  }

  .muted,
  .empty,
  .incomplete {
    color: var(--muted);
  }

  .target {
    display: block;
    font-size: 0.85rem;
    color: var(--accent);
  }

  .target.below,
  .target.above {
    color: var(--missing);
    font-weight: bold;
  }

  .incomplete {
    display: block;
    font-size: 0.85rem;
  }

  .empty {
    text-align: center;
  }
</style>
