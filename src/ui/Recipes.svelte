<script lang="ts">
  import type { Recipe } from '../domain/recipes';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
  import Fab from './Fab.svelte';
  import RecipeEditor from './RecipeEditor.svelte';
  import RecipeSearch from './RecipeSearch.svelte';

  let { trackedNutrients, language }: { trackedNutrients: NutrientKey[]; language: Language } = $props();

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
  </header>

  <main class="list-page">
    <RecipeSearch onPick={(recipe) => (editing = recipe)} />
  </main>

  <Fab label={t('newRecipe')} onclick={newRecipe} />
{/if}
