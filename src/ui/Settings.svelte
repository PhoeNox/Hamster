<script lang="ts">
  import { languages, type Language, type Settings } from '../domain/settings';
  import { saveSettings } from '../storage/db';
  import { languageNames } from '../i18n/messages';
  import { t } from '../i18n/i18n.svelte';

  let { settings, onBack }: { settings: Settings; onBack: () => void } = $props();

  async function changeLanguage(event: Event & { currentTarget: HTMLSelectElement }) {
    const language = event.currentTarget.value as Language;
    const changed = { ...settings, language };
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
</main>

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }
</style>
