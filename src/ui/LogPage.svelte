<script lang="ts">
  import { logFood, startMeal, type FoodEntryDraft, type MealDraft, type Occasion } from '../domain/diary';
  import type { Food } from '../domain/foods';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Recipe } from '../domain/recipes';
  import { initialAmount } from '../domain/units';
  import { logLabel, t } from '../i18n/i18n.svelte';
  import { nowOn } from './clock.svelte';
  import EntryEditor from './EntryEditor.svelte';
  import Finder from './Finder.svelte';
  import Icon from './Icon.svelte';
  import MealEditor from './MealEditor.svelte';
  import RecipeLogger from './RecipeLogger.svelte';

  let {
    day,
    occasion,
    trackedNutrients,
    onDone,
  }: {
    day: string;
    occasion: Occasion;
    trackedNutrients: NutrientKey[];
    onDone: () => void;
  } = $props();

  type Choice = { kind: 'food'; entry: FoodEntryDraft } | { kind: 'recipe'; recipe: Recipe } | { kind: 'meal'; meal: MealDraft };

  let query = $state('');
  let chosen = $state.raw<Choice>();

  function pickFood(food: Food) {
    const time = nowOn(day);
    const entry = logFood(food, initialAmount, time, occasion);
    chosen = { kind: 'food', entry };
  }

  function newMeal() {
    const time = nowOn(day);
    const meal = startMeal(time, occasion);
    chosen = { kind: 'meal', meal };
  }

  function backToLogPage() {
    chosen = undefined;
  }
</script>

{#if chosen?.kind === 'food'}
  <EntryEditor entry={chosen.entry} {trackedNutrients} onCancel={backToLogPage} {onDone} />
{:else if chosen?.kind === 'recipe'}
  <RecipeLogger recipe={chosen.recipe} {day} {occasion} onCancel={backToLogPage} {onDone} />
{:else if chosen?.kind === 'meal'}
  <MealEditor meal={chosen.meal} {trackedNutrients} onCancel={backToLogPage} {onDone} />
{:else}
  <Finder
    mode="pickFoodOrRecipe"
    title={logLabel(occasion)}
    onPick={pickFood}
    onPickRecipe={(recipe) => (chosen = { kind: 'recipe', recipe })}
    onCancel={onDone}
    bind:query
  >
    {#snippet actions()}
      <button type="button" onclick={newMeal}>
        <Icon name="layers" />
        {t('newMeal')}
      </button>
    {/snippet}
  </Finder>
{/if}
