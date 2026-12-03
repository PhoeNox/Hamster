<script lang="ts">
  import { addDays, dayOf } from '../domain/diary';
  import { formatDay, t } from '../i18n/i18n.svelte';

  let { onOpenSettings, onOpenFoods }: { onOpenSettings: () => void; onOpenFoods: () => void } = $props();

  const today = dayOf(new Date());
  let day = $state(today);
</script>

<header>
  <h1>{t('appTitle')}</h1>
  <div class="actions">
    <button type="button" onclick={onOpenFoods}>{t('foods')}</button>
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
  <p class="empty">{t('noEntries')}</p>
</main>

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

  .empty {
    color: var(--muted);
    text-align: center;
  }
</style>
