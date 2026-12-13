<script lang="ts">
  import { logFood, timeOnDay, type FoodEntry, type Occasion } from '../domain/diary';
  import type { Food, Serving } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { initialAmount } from '../domain/units';
  import { t } from '../i18n/i18n.svelte';
  import BarcodePicker from './BarcodePicker.svelte';
  import EntryEditor from './EntryEditor.svelte';
  import FoodPicker from './FoodPicker.svelte';

  let {
    day,
    trackedNutrients,
    language,
    kind,
    occasion,
    onDone,
  }: {
    day: string;
    trackedNutrients: NutrientKey[];
    language: Language;
    kind: 'food' | 'barcode';
    occasion: Occasion;
    onDone: () => void;
  } = $props();

  let editing = $state.raw<{ entry: FoodEntry; servings: Serving[] }>();

  function startEntry(food: Food) {
    const now = new Date();
    const time = timeOnDay(day, now);
    const id = crypto.randomUUID();
    const entry = logFood(id, food, initialAmount, time, occasion);
    editing = { entry, servings: food.servings };
  }
</script>

{#if editing}
  <EntryEditor {...editing} {onDone} />
{:else if kind === 'barcode'}
  <BarcodePicker {trackedNutrients} {language} onPick={startEntry} onCancel={onDone} />
{:else}
  <FoodPicker title={t('logFood')} {trackedNutrients} {language} onPick={startEntry} onCancel={onDone} />
{/if}
