import { describe, expect, it } from 'vitest';
import { readSettings, saveSettings } from './db';

describe('settings', () => {
  it('default to the browser language until a choice is saved', async () => {
    const initial = await readSettings(['de-DE']);
    expect(initial.language).toBe('de');

    const chosen = { ...initial, language: 'en' as const };
    await saveSettings(chosen);

    const reloaded = await readSettings(['de-DE']);
    expect(reloaded).toEqual(chosen);
  });
});
