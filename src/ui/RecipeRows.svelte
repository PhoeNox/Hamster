<script lang="ts">
  import type { Recipe } from '../domain/recipes';

  let { recipes, onPick }: { recipes: Recipe[]; onPick: (recipe: Recipe) => void } = $props();
</script>

<ul class="rows">
  {#each recipes as recipe (recipe.id)}
    <li>
      <button type="button" onclick={() => onPick(recipe)}>{recipe.name}</button>
    </li>
  {/each}
</ul>
