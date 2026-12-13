<script lang="ts">
  import type { Recipe } from '../domain/recipes';
  import type { EditorSession } from './editorSession.svelte';
  import DeleteBlocked from './DeleteBlocked.svelte';

  let { label, session }: { label: string; session: EditorSession } = $props();

  let blockedBy = $state.raw<Recipe[]>([]);

  async function remove() {
    blockedBy = await session.remove();
  }
</script>

<button type="button" class="destructive" onclick={remove}>{label}</button>
<DeleteBlocked {blockedBy} />
