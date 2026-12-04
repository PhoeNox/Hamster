import { describe, expect, it } from 'vitest';
import { t, tCount } from './i18n.svelte';

describe('counted messages', () => {
  it('render the singular for one and the plural with the count otherwise', () => {
    const rendered = [0, 1, 2].map((count) => tCount('entryCountOne', 'entryCount', count));

    expect(rendered).toEqual(['0 Entries', '1 Entry', '2 Entries']);
  });

  it('cannot be fetched through t', () => {
    // @ts-expect-error a counted message renders only through tCount
    t('entryCount');
    // @ts-expect-error a counted message renders only through tCount
    t('entryCountOne');
  });

  it('accept only counted messages in tCount', () => {
    // @ts-expect-error a plain message has no count to render
    tCount('today', 'entryCount', 2);
  });
});
