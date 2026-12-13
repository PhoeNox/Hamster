import { describe, expect, it, vi } from 'vitest';
import { saveSettings } from '../storage/db';
import { currentSettings, settingsLoaded } from './settings.svelte';

describe('currentSettings', () => {
  it('follows the saved Settings', async () => {
    await vi.waitFor(() => expect(settingsLoaded()).toBe(true));

    await saveSettings({ trackedNutrients: ['protein'], language: 'de' });

    await vi.waitFor(() => expect(currentSettings()).toEqual({ trackedNutrients: ['protein'], language: 'de' }));
  });
});
