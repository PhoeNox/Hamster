import { describe, expect, it } from 'vitest';
import { defaultSettings, setTracked } from './settings';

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

describe('setTracked', () => {
  it('adds a Nutrient in catalog order', () => {
    expect(setTracked(['energy', 'protein', 'calcium'], 'fat', true)).toEqual(['energy', 'protein', 'fat', 'calcium']);
  });

  it('removes a Nutrient', () => {
    expect(setTracked(['energy', 'protein', 'fat'], 'protein', false)).toEqual(['energy', 'fat']);
  });
});
