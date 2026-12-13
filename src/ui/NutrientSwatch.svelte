<script module lang="ts">
  import type { NutrientKey } from '../domain/nutrients';

  const colours: Partial<Record<NutrientKey, string>> = {
    fat: 'var(--fat)',
    protein: 'var(--protein)',
    carbohydrates: 'var(--carbohydrates)',
  };

  export function nutrientColour(nutrient: NutrientKey): string | undefined {
    return colours[nutrient];
  }
</script>

<script lang="ts">
  let { nutrient }: { nutrient: NutrientKey } = $props();
</script>

<span class="swatch" style:background={nutrientColour(nutrient)} aria-hidden="true"></span>

<style>
  .swatch {
    display: inline-block;
    width: 0.5rem;
    height: 0.5rem;
    margin-inline-end: var(--space-2);
    border-radius: var(--radius-pill);
    vertical-align: middle;
  }
</style>
