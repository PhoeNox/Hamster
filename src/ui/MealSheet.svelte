<script lang="ts">
  import { clockTimeOf, type Meal } from '../domain/diary';
  import type { NutrientKey } from '../domain/nutrients';
  import { deleteEntry } from '../storage/db';
  import { formatNumber, t } from '../i18n/i18n.svelte';
  import BottomSheet from './BottomSheet.svelte';
  import EntryNutrients from './EntryNutrients.svelte';
  import { occasionLabels } from './OccasionSelect.svelte';

  let {
    meal,
    trackedNutrients,
    onClose,
  }: { meal: Meal; trackedNutrients: NutrientKey[]; onClose: (editMeal: boolean) => void } = $props();

  let sheet: BottomSheet;
  let editMeal = false;

  function edit() {
    editMeal = true;
    sheet.close();
  }

  async function remove() {
    await deleteEntry(meal.id);
    sheet.close();
  }
</script>

<BottomSheet bind:this={sheet} title={meal.name} onClose={() => onClose(editMeal)}>
  <div class="content">
    <p class="fact">
      <span>{t('occasion')}</span>
      <span>{t(occasionLabels[meal.occasion])}</span>
    </p>
    <p class="fact">
      <span>{t('time')}</span>
      <span>{clockTimeOf(meal.time)}</span>
    </p>

    <section aria-label={t('foods')}>
      <h3>{t('foods')}</h3>
      <ul>
        {#each meal.portions as portion, index (index)}
          <li>
            <span>{portion.name}</span>
            <span class="muted">{formatNumber(portion.amount)} {portion.baseUnit}</span>
          </li>
        {/each}
      </ul>
    </section>

    <EntryNutrients portions={meal.portions} {trackedNutrients} />

    <button type="button" class="primary" onclick={edit}>{t('editMeal')}</button>
    <button type="button" class="destructive" onclick={remove}>{t('deleteEntry')}</button>
  </div>
</BottomSheet>

<style>
  .content {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .fact {
    display: flex;
    justify-content: space-between;
    gap: var(--space-4);
    margin: 0;
  }

  h3 {
    margin: 0 0 var(--space-2);
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  li {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    padding-block: var(--space-2);
  }

  li + li {
    border-top: 1px solid var(--line);
  }

  .muted {
    color: var(--muted);
  }

  .destructive {
    margin-top: var(--space-4);
  }
</style>
