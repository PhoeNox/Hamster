<script lang="ts">
  import { logFood, timeOnDay, type FoodEntry } from '../domain/diary';
  import type { Food, Serving } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
  import EntryEditor from './EntryEditor.svelte';
  import FoodPicker from './FoodPicker.svelte';

  let {
    day,
    trackedNutrients,
    language,
    onDone,
  }: { day: string; trackedNutrients: NutrientKey[]; language: Language; onDone: () => void } = $props();

  let editing = $state.raw<{ entry: FoodEntry; servings: Serving[] }>();

  function startEntry(food: Food) {
    const now = new Date();
    const time = timeOnDay(day, now);
    const id = crypto.randomUUID();
    const entry = logFood(id, food, 100, time);
    editing = { entry, servings: food.servings };
  }
</script>

{#if editing}
  <EntryEditor {...editing} isNew {onDone} />
{:else}
  <FoodPicker title={t('logFood')} {trackedNutrients} {language} onPick={startEntry} onCancel={onDone} />
{/if}
