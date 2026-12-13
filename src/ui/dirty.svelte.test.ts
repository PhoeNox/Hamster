import { describe, expect, it } from 'vitest';
import { trackDirty } from './dirty.svelte';

describe('trackDirty', () => {
  it('is clean while the value equals its initial value', () => {
    const form = $state({ name: 'Oats', servings: [{ name: 'Bowl', amount: 60 }] });
    const tracker = trackDirty(() => form);

    expect(tracker.dirty).toBe(false);
  });

  it('turns dirty once a nested field changes', () => {
    const form = $state({ name: 'Oats', servings: [{ name: 'Bowl', amount: 60 }] });
    const tracker = trackDirty(() => form);
    expect(tracker.dirty).toBe(false);

    form.servings[0].amount = 80;

    expect(tracker.dirty).toBe(true);
  });

  it('turns clean again once the value returns to its initial value', () => {
    let name = $state('Oats');
    const tracker = trackDirty(() => name);
    expect(tracker.dirty).toBe(false);

    name = 'Rolled oats';
    name = 'Oats';

    expect(tracker.dirty).toBe(false);
  });
});
