<script lang="ts">
  import { liveQuery } from 'dexie';
  import { nutrientCatalog, nutrientGroups, nutrientKeys, type NutrientKey } from '../domain/nutrients';
  import { languages, setTracked, type Language, type Settings } from '../domain/settings';
  import { targetsOn, type DailyTarget } from '../domain/targets';
  import { readDailyTargets, saveDailyTarget, saveSettings } from '../storage/db';
  import { exportAll, importAll } from '../backup/backup';
  import { reloadTrackedNutrients } from '../openFoodFacts/reload';
  import { languageNames } from '../i18n/messages';
  import { nutrientGroupName, nutrientName, t } from '../i18n/i18n.svelte';
  import { today } from './clock.svelte';
  import Icon from './Icon.svelte';

  let { settings }: { settings: Settings } = $props();

  async function changeLanguage(event: Event & { currentTarget: HTMLSelectElement }) {
    const language = event.currentTarget.value as Language;
    const changed = { ...settings, language };
    await saveSettings(changed);
  }

  async function toggleTracked(key: NutrientKey, event: Event & { currentTarget: HTMLInputElement }) {
    const trackedNutrients = setTracked(settings.trackedNutrients, key, event.currentTarget.checked);
    const changed = { ...settings, trackedNutrients };
    await saveSettings(changed);
  }

  let reload: 'busy' | 'done' | 'failed' | undefined = $state();

  async function reloadMissingValues() {
    reload = 'busy';
    try {
      await reloadTrackedNutrients(settings.trackedNutrients);
      reload = 'done';
    } catch (error) {
      console.error(error);
      reload = 'failed';
    }
  }

  let importFailed = $state(false);

  async function exportData() {
    const backup = await exportAll();
    const url = URL.createObjectURL(backup);
    const link = document.createElement('a');
    link.href = url;
    const day = today();
    link.download = `hamster-${day}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importData(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !confirm(t('confirmImport'))) return;
    try {
      await importAll(file);
      importFailed = false;
    } catch {
      importFailed = true;
    }
  }

  const targets = liveQuery(() => readDailyTargets());
  const currentTargets = $derived.by(() => {
    if (!$targets) return undefined;
    const day = today();
    return targetsOn(day, $targets);
  });

  async function changeTarget(
    nutrient: NutrientKey,
    bound: 'min' | 'max',
    event: Event & { currentTarget: HTMLInputElement },
  ) {
    const value = event.currentTarget.valueAsNumber;
    const current = currentTargets?.[nutrient];
    const validFrom = today();
    const target: DailyTarget = { nutrient, min: current?.min, max: current?.max, validFrom };
    target[bound] = Number.isNaN(value) ? undefined : value;
    await saveDailyTarget(target);
  }

  async function removeTarget(nutrient: NutrientKey) {
    const validFrom = today();
    const ended: DailyTarget = { nutrient, validFrom };
    await saveDailyTarget(ended);
  }
</script>

<header>
  <h1>{t('settings')}</h1>
</header>

<main>
  <section>
    <h2>{t('language')}</h2>
    <select aria-label={t('language')} value={settings.language} onchange={changeLanguage}>
      {#each languages as language (language)}
        <option value={language}>{languageNames[language]}</option>
      {/each}
    </select>
  </section>

  <section>
    <h2>{t('trackedNutrients')}</h2>
    {#each nutrientGroups as group (group)}
      <fieldset>
        <legend>{nutrientGroupName(group)}</legend>
        {#each nutrientKeys.filter((key) => nutrientCatalog[key].group === group) as key (key)}
          <label>
            {nutrientName(key)}
            <input
              type="checkbox"
              role="switch"
              checked={settings.trackedNutrients.includes(key)}
              onchange={(event) => toggleTracked(key, event)}
            />
          </label>
        {/each}
      </fieldset>
    {/each}
    <button type="button" disabled={reload === 'busy'} onclick={reloadMissingValues}>{t('reloadTrackedNutrients')}</button>
    {#if reload === 'busy'}
      <p>{t('reloading')}</p>
    {:else if reload === 'done'}
      <p>{t('reloadDone')}</p>
    {:else if reload === 'failed'}
      <p role="alert">{t('openFoodFactsUnavailable')}</p>
    {/if}
  </section>

  {#if currentTargets}
    <section>
      <h2>{t('dailyTargets')}</h2>
      {#each settings.trackedNutrients as key (key)}
        {@const target = currentTargets[key]}
        <div class="target">
          <span class="name">{nutrientName(key)} <span class="unit">{nutrientCatalog[key].unit}</span></span>
          <input
            type="number"
            inputmode="decimal"
            min="0"
            step="any"
            aria-label="{nutrientName(key)} {t('minimum')}"
            placeholder={t('minimum')}
            value={target?.min ?? ''}
            onchange={(event) => changeTarget(key, 'min', event)}
          />
          <input
            type="number"
            inputmode="decimal"
            min="0"
            step="any"
            aria-label="{nutrientName(key)} {t('maximum')}"
            placeholder={t('maximum')}
            value={target?.max ?? ''}
            onchange={(event) => changeTarget(key, 'max', event)}
          />
          <button
            type="button"
            class="remove"
            aria-label="{nutrientName(key)}: {t('removeTarget')}"
            disabled={!target}
            onclick={() => removeTarget(key)}
          >
            <Icon name="trash" />
          </button>
        </div>
      {/each}
    </section>
  {/if}

  <section>
    <h2>{t('backup')}</h2>
    <button type="button" onclick={exportData}>{t('exportData')}</button>
    <label class="import">
      {t('importData')}
      <input type="file" accept="application/json,.json" onchange={importData} />
    </label>
    {#if importFailed}
      <p role="alert">{t('importFailed')}</p>
    {/if}
  </section>
</main>

<style>
  main,
  section,
  fieldset {
    display: flex;
    flex-direction: column;
  }

  main {
    gap: var(--space-4);
  }

  section {
    gap: var(--space-3);
    padding: var(--space-5) var(--space-4);
    border-radius: var(--radius-l);
    background: var(--card);
  }

  h2,
  p {
    margin: 0;
  }

  fieldset {
    margin: 0;
    padding: 0;
    border: none;
  }

  legend {
    padding: 0;
    margin-block-end: var(--space-1);
    color: var(--muted);
    font-size: var(--text-s);
    font-weight: 600;
  }

  fieldset label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-3);
    border-block-end: 1px solid var(--line);
  }

  fieldset label:last-child {
    border-block-end: none;
  }

  input[role='switch'] {
    appearance: none;
    flex: none;
    position: relative;
    width: 2.75rem;
    height: 1.625rem;
    border: none;
    border-radius: var(--radius-pill);
    background: var(--neutral);
    cursor: pointer;
    transition: background-color 0.15s;
  }

  input[role='switch']::before {
    content: '';
    position: absolute;
    inset-block-start: 0.1875rem;
    inset-inline-start: 0.1875rem;
    width: 1.25rem;
    height: 1.25rem;
    border-radius: var(--radius-pill);
    background: var(--card);
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.25);
    transition: translate 0.15s;
  }

  input[role='switch']:checked {
    background: var(--accent);
  }

  input[role='switch']:checked::before {
    translate: 1.125rem 0;
  }

  .target {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) var(--tap-target);
    align-items: center;
    gap: var(--space-1) var(--space-2);
  }

  .target + .target {
    padding-block-start: var(--space-3);
    border-block-start: 1px solid var(--line);
  }

  .name {
    grid-column: 1 / 3;
  }

  .unit {
    color: var(--muted);
    font-size: var(--text-s);
  }

  .target input {
    inline-size: 100%;
  }

  .remove {
    grid-column: 3;
    grid-row: 1 / 3;
  }

  .import {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: var(--tap-target);
    margin-block-start: var(--space-2);
    padding: 0 var(--space-3);
    border: 1px solid var(--line);
    border-radius: var(--radius-s);
    cursor: pointer;
  }

  .import:has(:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .import input {
    position: absolute;
    width: 1px;
    height: 1px;
    min-height: 0;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
