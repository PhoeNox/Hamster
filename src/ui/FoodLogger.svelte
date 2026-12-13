<script lang="ts">
  import type { Occasion } from '../domain/diary';
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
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

  let editing = $state.raw<{ food: Food; time: string }>();

  function startEntry(food: Food) {
    const time = nowOn(day);
    editing = { food, time };
  }
</script>

{#if editing}
  <EntryEditor {...editing} {occasion} {onDone} />
{:else if kind === 'barcode'}
  <BarcodePicker {trackedNutrients} {language} onPick={startEntry} onCancel={onDone} />
{:else}
  <FoodPicker title={t('logFood')} {trackedNutrients} {language} onPick={startEntry} onCancel={onDone} />
{/if}
