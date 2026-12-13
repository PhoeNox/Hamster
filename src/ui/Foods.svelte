<script lang="ts">
  import { customFoodDraft, type Food, type FoodDraft } from '../domain/foods';
  import { t } from '../i18n/i18n.svelte';
  import Fab from './Fab.svelte';
  import FoodEditor from './FoodEditor.svelte';
  import Finder from './Finder.svelte';

  let editing = $state.raw<Food | FoodDraft>();

  function close() {
    editing = undefined;
  }

  function newFood() {
    editing = customFoodDraft();
  }
</script>

{#if editing}
  <FoodEditor food={editing} onCancel={close} onDone={close} onDeleted={close} />
{:else}
  <header>
    <h1>{t('foods')}</h1>
  </header>

  <main class="list-page">
    <Finder mode="foods" onPick={(food) => (editing = food)} onDraft={(draft) => (editing = draft)} />
  </main>

  <Fab label={t('newFood')} onclick={newFood} />
{/if}
