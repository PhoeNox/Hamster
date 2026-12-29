import { describe, expect, it } from 'vitest';
import { formatNutrient, t, tCount } from './i18n.svelte';

describe('formatNutrient', () => {
  it('rounds energy to whole kcal and every other Nutrient to one decimal', () => {
    expect([formatNutrient('energy', 116.7), formatNutrient('protein', 2.46)]).toEqual(['117', '2.5']);
  });
});

describe('counted messages', () => {
  it('render the singular for one and the plural with the count otherwise', () => {
    const rendered = [0, 1, 2].map((count) => tCount('entryWithoutValueCountOne', 'entryWithoutValueCount', count));

    expect(rendered).toEqual(['0 Entries without value', '1 Entry without value', '2 Entries without value']);
  });

  it('render a fractional count with up to two decimals', () => {
    expect(tCount('mealServingsOne', 'mealServings', 1 / 3)).toBe('0.33 Servings');
  });

  it('cannot be fetched through t', () => {
    // @ts-expect-error a counted message renders only through tCount
    t('entryWithoutValueCount');
    // @ts-expect-error a counted message renders only through tCount
    t('entryWithoutValueCountOne');
  });

  it('accept only counted messages in tCount', () => {
    // @ts-expect-error a plain message has no count to render
    tCount('today', 'entryWithoutValueCount', 2);
  });
});
