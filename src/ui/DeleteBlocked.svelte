<script lang="ts">
  import type { Recipe } from '../domain/recipes';
  import { t } from '../i18n/i18n.svelte';

  let { blockedBy }: { blockedBy: Recipe[] } = $props();
</script>

{#if blockedBy.length > 0}
  <div role="alert">
    <p>{t('deleteBlocked')}</p>
    <ul>
      {#each blockedBy as recipe (recipe.id)}
        <li>{recipe.name}</li>
      {/each}
    </ul>
  </div>
{/if}

<style>
  [role='alert'] {
    color: var(--muted);
  }
</style>
