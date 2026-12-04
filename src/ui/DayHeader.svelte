<script lang="ts">
  import { addDays, relativeDay } from '../domain/diary';
  import { formatDay, t } from '../i18n/i18n.svelte';
  import { today } from './clock';

  let { day = $bindable() }: { day: string } = $props();

  const weekday: Intl.DateTimeFormatOptions = { weekday: 'long' };
  const fullDate: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
  const weekdayAndDate: Intl.DateTimeFormatOptions = { ...weekday, ...fullDate };

  let picker: HTMLInputElement;
  const relative = $derived.by(() => {
    const currentDay = today();
    return relativeDay(day, currentDay);
  });

  function pick(event: Event & { currentTarget: HTMLInputElement }) {
    const picked = event.currentTarget.value;
    if (picked) day = picked;
  }
</script>

<nav aria-label={t('changeDay')}>
  <button type="button" class="step" aria-label={t('previousDay')} onclick={() => (day = addDays(day, -1))}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m15 18-6-6 6-6" />
    </svg>
  </button>
  <div class="date">
    <button type="button" class="label" onclick={() => picker.showPicker()}>
      {#if relative}
        <span class="name">{t(relative)}</span>
        <span class="full">{formatDay(day, weekdayAndDate)}</span>
      {:else}
        <span class="name">{formatDay(day, weekday)}</span>
        <span class="full">{formatDay(day, fullDate)}</span>
      {/if}
    </button>
    <input bind:this={picker} type="date" value={day} onchange={pick} tabindex="-1" aria-hidden="true" />
  </div>
  <button type="button" class="step" aria-label={t('nextDay')} onclick={() => (day = addDays(day, 1))}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
  </button>
  {#if relative !== 'today'}
    <button type="button" class="link back" onclick={() => (day = today())}>{t('today')}</button>
  {/if}
</nav>

<style>
  nav {
    display: grid;
    grid-template-columns: var(--tap-target) 1fr var(--tap-target);
    align-items: center;
    gap: var(--space-2);
  }

  .step {
    width: var(--tap-target);
    padding: 0;
    border-radius: var(--radius-pill);
    display: grid;
    place-items: center;
  }

  .date {
    position: relative;
  }

  .label {
    width: 100%;
    border: none;
    background: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 2px 0;
  }

  .name {
    font-family: var(--font-display);
    font-size: var(--text-2xl);
    font-weight: 560;
    line-height: 1.1;
  }

  .full {
    font-size: var(--text-s);
    color: var(--muted);
  }

  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    pointer-events: none;
  }

  .back {
    grid-column: 2;
    justify-self: center;
  }
</style>
