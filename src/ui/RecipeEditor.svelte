<script lang="ts">
  import { ingredientAmounts } from '../domain/amountList';
  import { recipeFromForm } from '../domain/recipeForm';
  import { nutrientsPerServing, wouldCycle, type Recipe, type RecipeDraft } from '../domain/recipes';
  import { deleteRecipe, saveRecipe } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import AmountList from './AmountList.svelte';
  import { amountList } from './amountList.svelte';
  import { liveCatalog } from './catalog.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import { editorSession, type EditorSession } from './editorSession.svelte';
  import NutrientList from './NutrientList.svelte';
  import { currentSettings } from './settings.svelte';

  let {
    recipe,
    onDone,
    onDuplicate,
  }: {
    recipe: Recipe | RecipeDraft;
    onDone: () => void;
    onDuplicate: (recipe: RecipeDraft) => void;
  } = $props();

  const trackedNutrients = $derived(currentSettings().trackedNutrients);

  const session: EditorSession<Recipe | RecipeDraft> = editorSession(() => recipe, {
    draft: () => draft,
    save: saveRecipe,
    delete: deleteRecipe,
    onDone: () => onDone(),
  });
  const { initial } = session;
  let name = $state(initial.name);
  let servings = $state(initial.servings);
  const ingredients = amountList(initial.ingredients, ingredientAmounts);
  const catalog = liveCatalog();

  const draft = $derived(recipeFromForm(initial, { name, servings, ingredients: ingredients.items }));
  const cycle = $derived(draft && catalog.current ? wouldCycle(draft, catalog.current.recipes) : false);
  const refusedAsCycle = $derived(session.refusal?.reason === 'cycle');
  const perServing = $derived.by(() => {
    const current = catalog.current;
    if (!draft || !current || cycle) return undefined;
    return nutrientsPerServing(draft, trackedNutrients, current.foods, current.recipes);
  });
</script>

<AmountList list={ingredients} legend={t('ingredients')} addLabel={t('addIngredient')} removeLabel={t('removeIngredient')}>
  {#snippet page(ingredientsFieldset)}
    <form onsubmit={session.save}>
      <FullScreenPage title={initial.name || t('newRecipe')} onCancel={onDone} {session} deleteLabel={t('deleteRecipe')}>
        <label>
          {t('name')}
          <input bind:value={name} required />
        </label>

        <label>
          {t('yieldedServings')}
          <input type="number" inputmode="decimal" min="0.01" step="any" bind:value={servings} required />
        </label>

        {#if perServing}
          <NutrientList title={t('nutrientsPerServing')} totals={perServing} />
        {/if}

        {@render ingredientsFieldset()}

        {#if cycle || refusedAsCycle}
          <p role="alert">{t('recipeCycle')}</p>
        {/if}

        {#snippet actions()}
          <button type="button" onclick={() => onDuplicate(initial)}>{t('duplicate')}</button>
          <button type="submit" class="primary" disabled={!draft || cycle}>{t('save')}</button>
        {/snippet}
      </FullScreenPage>
    </form>
  {/snippet}
</AmountList>

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }

  label input[type='number'] {
    width: 7rem;
  }

  p {
    margin: 0;
  }

  [role='alert'] {
    color: var(--muted);
  }
</style>
