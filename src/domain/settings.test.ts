import { describe, expect, it } from 'vitest';
import { defaultSettings } from './settings';

describe('defaultSettings', () => {
  it('tracks energy and Macronutrients', () => {
    const settings = defaultSettings(['en-US']);
    expect(settings.trackedNutrients).toEqual(['energy', 'protein', 'fat', 'carbohydrates']);
  });

  it('follows the first supported browser language', () => {
    expect(defaultSettings(['fr-FR', 'de-AT', 'en']).language).toBe('de');
    expect(defaultSettings(['fr-FR']).language).toBe('en');
  });
});
