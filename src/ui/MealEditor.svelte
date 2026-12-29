<script lang="ts">
  import { portionAmounts } from '../domain/amountList';
  import { entryTotals, type Meal, type MealDraft } from '../domain/diary';
  import { knownValues, type EnteredValues, type NutrientValues } from '../domain/foods';
  import { losesAllInput, mealContentOf, mealFromForm, scaleNutrients, switchContent, type MealContent } from '../domain/mealForm';
  import { positiveQuantity } from '../domain/units';
  import { deleteEntry, saveEntry, saveMealAsRecipe } from '../storage/db';
  import { t } from '../i18n/i18n.svelte';
  import AmountList from './AmountList.svelte';
  import { amountList } from './amountList.svelte';
  import ConfirmSheet from './ConfirmSheet.svelte';
  import EntryFields from './EntryFields.svelte';
  import NutrientFields from './NutrientFields.svelte';
  import NutrientList from './NutrientList.svelte';
  import { editorSession, type EditorSession } from './editorSession.svelte';
  import FullScreenPage from './FullScreenPage.svelte';
  import { currentSettings } from './settings.svelte';

  let {
    meal,
    onCancel,
    onDone,
  }: {
    meal: Meal | MealDraft;
    onCancel: () => void;
    onDone: () => void;
  } = $props();

  const contents: MealContent[] = ['nutrients', 'foods'];

  const trackedNutrients = $derived(currentSettings().trackedNutrients);

  const session: EditorSession<Meal | MealDraft> = editorSession(() => meal, {
    draft: () => draft,
    hiddenInput: () => (content === 'foods' ? knownValues(entered) : portions.items),
    save: saveEntry,
    delete: deleteEntry,
    onDone: () => onDone(),
    onDeleted: () => onDone(),
  });
  const { initial } = session;
  let name = $state(initial.name);
  let time = $state(initial.time);
  let occasion = $state(initial.occasion);
  let servingsQuantity = $state<number | null>(initial.servings);
  // The count of Servings the content holds: the last valid one entered.
  let servings = initial.servings;
  let content = $state(mealContentOf(initial));
  let entered = $state<EnteredValues>({ ...initial.nutrients });
  let prefilled: NutrientValues = {};
  const portions = amountList(initial.portions ?? [], portionAmounts);

  let form = $state<HTMLFormElement>();
  let savedAsRecipe = $state(false);
  let askingToSave = $state(false);
  const deletedFoods = $derived(session.refusal?.reason === 'deletedFoods' ? session.refusal.foods : []);

  const draft = $derived(
    mealFromForm(initial, { name, time, occasion, servings: positiveQuantity(servingsQuantity), content, entered, portions: portions.items }),
  );

  function changeServings(quantity: number | null) {
    servingsQuantity = quantity;
    const next = positiveQuantity(quantity);
    if (next === undefined) return;
    portions.scale(servings, next);
    ({ entered, prefilled } = scaleNutrients({ entered, prefilled }, servings, next));
    servings = next;
  }

  function showContent(next: MealContent) {
    const input = { content, entered, prefilled, portions: portions.items };
    ({ content, entered, prefilled } = switchContent(input, next, trackedNutrients));
  }

  function save(event: SubmitEvent) {
    if (losesAllInput({ content, entered, portions: portions.items }, trackedNutrients)) {
      event.preventDefault();
      askingToSave = true;
      return;
    }
    return session.save(event);
  }

  async function saveAsRecipe() {
    if (!form) throw new Error('Save as Recipe ran before the Meal form was mounted');
    if (!form.reportValidity()) return;
    const written = await session.saveWith((edited) => {
      if (!edited.portions) throw new Error('Saved a Meal without Portions as a Recipe');
      return saveMealAsRecipe(edited);
    });
    savedAsRecipe = written.ok;
  }
</script>

<form bind:this={form} onsubmit={save}>
  <FullScreenPage title={session.saved ? t('editMeal') : t('newMeal')} {onCancel} {session} deleteLabel={t('deleteEntry')}>
    <label>
      {t('name')}
      <input bind:value={name} required />
    </label>

    <EntryFields bind:time bind:occasion>
      {#snippet amount()}
        <label>
          {t('servingsEaten')}
          <input
            class="servings"
            type="number"
            inputmode="decimal"
            min="0"
            step="any"
            bind:value={() => servingsQuantity, changeServings}
            required
          />
        </label>
      {/snippet}
    </EntryFields>

    <div class="content-choice" role="radiogroup" aria-label={t('mealEnteredAs')}>
      {#each contents as value (value)}
        <label>
          <input type="radio" name="content" {value} checked={content === value} onchange={() => showContent(value)} />
          {t(value)}
        </label>
      {/each}
    </div>

    <!-- Both contents stay mounted to keep their input; disabling the hidden one exempts it from the form's validation. -->
    <fieldset class="content" hidden={content !== 'nutrients'} disabled={content !== 'nutrients'}>
      <fieldset class="card">
        <legend>{t('nutrients')}</legend>
        <NutrientFields bind:entered />
      </fieldset>
    </fieldset>

    <fieldset class="content" hidden={content !== 'foods'} disabled={content !== 'foods'}>
      {#if draft?.portions?.length}
        {@const totals = entryTotals(draft, trackedNutrients)}
        <NutrientList title={t('nutrients')} {totals} />
      {/if}

      <AmountList list={portions} legend={t('foods')} addLabel={t('addFood')} removeLabel={t('removePortion')} />

      {#if savedAsRecipe}
        <p role="status">{t('savedAsRecipe')}</p>
      {/if}
      {#if deletedFoods.length > 0}
        <div role="alert">
          <p>{t('deletedFoodsBlockRecipe')}</p>
          <ul>
            {#each deletedFoods as name, index (index)}
              <li>{name}</li>
            {/each}
          </ul>
        </div>
      {/if}
    </fieldset>

    {#snippet actions()}
      {#if content === 'foods'}
        <button type="button" disabled={!draft} onclick={saveAsRecipe}>{t('saveAsRecipe')}</button>
      {/if}
      <button type="submit" class="primary" disabled={!draft}>{t('save')}</button>
    {/snippet}
  </FullScreenPage>

  {#if askingToSave}
    <ConfirmSheet
      title={t(content === 'foods' ? 'saveWithoutNutrients' : 'saveWithoutFoods')}
      confirmLabel={t('saveAnyway')}
      onConfirm={session.save}
      onKeepEditing={() => (askingToSave = false)}
    />
  {/if}
</form>

<style>
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }

  .servings {
    width: 7rem;
  }

  .content-choice {
    display: flex;
    gap: var(--space-1);
    padding: var(--space-1);
    border-radius: var(--radius-m);
    background: var(--track);
  }

  .content-choice label {
    position: relative;
    flex: 1 1 0;
    justify-content: center;
    border-radius: var(--radius-s);
  }

  .content-choice label:has(:checked) {
    background: var(--card);
    color: var(--accent);
    font-weight: 600;
  }

  .content-choice label:has(:focus-visible) {
    outline: 2px solid var(--accent);
  }

  .content-choice input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  .content {
    min-inline-size: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .content:not([hidden]) {
    display: grid;
    gap: var(--space-4);
  }

  p {
    margin: 0;
  }

  [role='alert'] {
    color: var(--muted);
  }
</style>
