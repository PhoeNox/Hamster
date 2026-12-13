<script lang="ts">
  import { duplicateRecipe, recipeDraft, type Recipe, type RecipeDraft } from '../domain/recipes';
  import type { NutrientKey } from '../domain/nutrients';
  import { t } from '../i18n/i18n.svelte';
  import Fab from './Fab.svelte';
  import Finder from './Finder.svelte';
  import RecipeEditor from './RecipeEditor.svelte';

  let { trackedNutrients }: { trackedNutrients: NutrientKey[] } = $props();

  let editing = $state.raw<Recipe | RecipeDraft>();

  function newRecipe() {
    editing = recipeDraft();
  }

  function duplicate(recipe: RecipeDraft) {
    const copySuffix = t('copySuffix');
    editing = duplicateRecipe(recipe, copySuffix);
  }
</script>

{#if editing}
  {#key editing}
    <RecipeEditor recipe={editing} {trackedNutrients} onDone={() => (editing = undefined)} onDuplicate={duplicate} />
  {/key}
{:else}
  <header>
    <h1>{t('recipes')}</h1>
  </header>

  <main class="list-page">
    <Finder mode="recipes" onPickRecipe={(recipe) => (editing = recipe)} />
  </main>

  <Fab label={t('newRecipe')} onclick={newRecipe} />
{/if}
