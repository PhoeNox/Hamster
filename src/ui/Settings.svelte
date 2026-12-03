<script lang="ts">
  import { nutrientCatalog, type NutrientKey } from '../domain/nutrients';
  import { languages, setTracked, type Language, type Settings } from '../domain/settings';
  import { saveSettings } from '../storage/db';
  import { exportAll, importAll } from '../backup/backup';
  import { dayOf } from '../domain/diary';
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

  let importFailed = $state(false);

  async function exportData() {
    const backup = await exportAll();
    const url = URL.createObjectURL(backup);
    const today = dayOf(new Date());
    const link = document.createElement('a');
    link.href = url;
    link.download = `libre-food-tracker-${today}.json`;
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
  </fieldset>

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

  label.nutrient {
    justify-content: start;
    gap: 0.5rem;
  }
</style>
