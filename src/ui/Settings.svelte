<script lang="ts">
  import { nutrientCatalog, type NutrientKey } from '../domain/nutrients';
  import { languages, setTracked, type Language, type Settings } from '../domain/settings';
  import { saveSettings } from '../storage/db';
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
