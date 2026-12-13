<script lang="ts">
  import type { Recipe } from '../domain/recipes';
  import DeleteBlocked from './DeleteBlocked.svelte';

  let { label, onDelete }: { label: string; onDelete: () => Promise<Recipe[] | void> } = $props();

  let blockedBy = $state.raw<Recipe[]>([]);

  async function remove() {
    blockedBy = (await onDelete()) ?? [];
  }
</script>

<button type="button" class="destructive" onclick={remove}>{label}</button>
<DeleteBlocked {blockedBy} />
