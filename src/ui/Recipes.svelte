<script lang="ts">
  import type { Recipe } from '../domain/recipes';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
  import RecipeEditor from './RecipeEditor.svelte';
  import RecipeSearch from './RecipeSearch.svelte';

  let {
    trackedNutrients,
    language,
    onBack,
  }: { trackedNutrients: NutrientKey[]; language: Language; onBack: () => void } = $props();

  let editing = $state.raw<Recipe>();

  function newRecipe() {
    const id = crypto.randomUUID();
    editing = { id, name: '', servings: 1, ingredients: [] };
  }

  function duplicate(recipe: Recipe) {
    const id = crypto.randomUUID();
    const name = `${recipe.name} (${t('copySuffix')})`;
    editing = { ...recipe, id, name };
  }
</script>

{#if editing}
  {#key editing.id}
    <RecipeEditor recipe={editing} {trackedNutrients} {language} onDone={() => (editing = undefined)} onDuplicate={duplicate} />
  {/key}
{:else}
  <header>
    <h1>{t('recipes')}</h1>
    <button type="button" onclick={onBack}>{t('back')}</button>
  </header>

  <main>
    <p><button type="button" onclick={newRecipe}>{t('newRecipe')}</button></p>
    <RecipeSearch onPick={(recipe) => (editing = recipe)} />
  </main>
{/if}
