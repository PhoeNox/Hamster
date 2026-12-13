<script lang="ts">
  import { logFood, type FoodEntryDraft, type Occasion } from '../domain/diary';
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { initialAmount } from '../domain/units';
  import { t } from '../i18n/i18n.svelte';
  import BarcodePicker from './BarcodePicker.svelte';
  import { nowOn } from './clock.svelte';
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

  let editing = $state.raw<FoodEntryDraft>();

  function startEntry(food: Food) {
    const time = nowOn(day);
    editing = logFood(food, initialAmount, time, occasion);
  }
</script>

{#if editing}
  <EntryEditor entry={editing} {trackedNutrients} {onDone} />
{:else if kind === 'barcode'}
  <BarcodePicker {trackedNutrients} {language} onPick={startEntry} onCancel={onDone} />
{:else}
  <FoodPicker title={t('logFood')} {trackedNutrients} {language} onPick={startEntry} onCancel={onDone} />
{/if}
