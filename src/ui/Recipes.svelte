<script lang="ts">
  import type { Recipe } from '../domain/recipes';
  import type { NutrientKey } from '../domain/nutrients';
  import type { Language } from '../domain/settings';
  import { t } from '../i18n/i18n.svelte';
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
    <button type="button" class="new" onclick={newRecipe}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
        <path d="M5 12h14M12 5v14" />
      </svg>
      {t('newRecipe')}
    </button>
    <RecipeSearch onPick={(recipe) => (editing = recipe)} />
  </main>
{/if}

<style>
  .new {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
  }
</style>
