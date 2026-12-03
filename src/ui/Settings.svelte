<script lang="ts">
  import { liveQuery } from 'dexie';
  import { today } from '../domain/diary';
  import { nutrientCatalog, type NutrientKey } from '../domain/nutrients';
  import { languages, setTracked, type Language, type Settings } from '../domain/settings';
  import { targetsOn, type DailyTarget } from '../domain/targets';
  import { readDailyTargets, saveDailyTarget, saveSettings } from '../storage/db';
  import { exportAll, importAll } from '../backup/backup';
  import { reloadTrackedNutrients } from '../openFoodFacts/reload';
  import { languageNames } from '../i18n/messages';
  import { nutrientName, t } from '../i18n/i18n.svelte';

  let { settings, onBack }: { settings: Settings; onBack: () => void } = $props();

  async function changeLanguage(event: Event & { currentTarget: HTMLSelectElement }) {
    const language = event.currentTarget.value as Language;
    const changed = { ...settings, language };
    await saveSettings(changed);
  }

  const catalogKeys = Object.keys(nutrientCatalog) as NutrientKey[];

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
    link.download = `libre-food-tracker-${day}.json`;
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
  <button type="button" onclick={onBack}>{t('back')}</button>
</header>

<main>
  <label>
    {t('language')}
    <select value={settings.language} onchange={changeLanguage}>
      {#each languages as language (language)}
        <option value={language}>{languageNames[language]}</option>
      {/each}
    </select>
  </label>

  <fieldset>
    <legend>{t('trackedNutrients')}</legend>
    {#each catalogKeys as key (key)}
      <label class="nutrient">
        <input
          type="checkbox"
          checked={settings.trackedNutrients.includes(key)}
          onchange={(event) => toggleTracked(key, event)}
        />
        {nutrientName(key)}
      </label>
    {/each}
    <button type="button" disabled={reload === 'busy'} onclick={reloadMissingValues}>{t('reloadTrackedNutrients')}</button>
    {#if reload === 'busy'}
      <p>{t('reloading')}</p>
    {:else if reload === 'done'}
      <p>{t('reloadDone')}</p>
    {:else if reload === 'failed'}
      <p role="alert">{t('openFoodFactsUnavailable')}</p>
    {/if}
  </fieldset>

  {#if currentTargets}
    <fieldset class="targets">
      <legend>{t('dailyTargets')}</legend>
      {#each settings.trackedNutrients as key (key)}
        {@const target = currentTargets[key]}
        <span>{nutrientName(key)}</span>
        <input
          type="number"
          min="0"
          step="any"
          aria-label="{nutrientName(key)} {t('minimum')}"
          placeholder={t('minimum')}
          value={target?.min ?? ''}
          onchange={(event) => changeTarget(key, 'min', event)}
        />
        <input
          type="number"
          min="0"
          step="any"
          aria-label="{nutrientName(key)} {t('maximum')}"
          placeholder={t('maximum')}
          value={target?.max ?? ''}
          onchange={(event) => changeTarget(key, 'max', event)}
        />
        <span class="unit">{nutrientCatalog[key].unit}</span>
        <button
          type="button"
          aria-label="{nutrientName(key)}: {t('removeTarget')}"
          disabled={!target}
          onclick={() => removeTarget(key)}>×</button
        >
      {/each}
    </fieldset>
  {/if}

  <fieldset>
    <legend>{t('backup')}</legend>
    <button type="button" onclick={exportData}>{t('exportData')}</button>
    <label>
      {t('importData')}
      <input type="file" accept="application/json,.json" onchange={importData} />
    </label>
    {#if importFailed}
      <p role="alert">{t('importFailed')}</p>
    {/if}
  </fieldset>
</main>

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }

  main {
    display: grid;
    gap: 1rem;
  }

  fieldset {
    display: grid;
    gap: 0.25rem;
    border: 1px solid var(--muted);
    border-radius: 0.5rem;
  }

  fieldset.targets {
    grid-template-columns: 1fr minmax(0, 6rem) minmax(0, 6rem) 2rem auto;
    align-items: center;
    gap: 0.25rem 0.5rem;
  }

  .unit {
    color: var(--muted);
  }

  label.nutrient {
    justify-content: start;
    gap: 0.5rem;
  }
</style>
