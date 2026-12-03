import { describe, expect, it } from 'vitest';
import type { Food } from '../domain/foods';
import { fillGaps, productName, toFoodDraft } from './mapping';
import milk from './fixtures/milk-de-liquid-calcium.json';
import nutella from './fixtures/nutella-solid.json';
import ritterSport from './fixtures/ritter-sport-marzipan-serving.json';

describe('toFoodDraft', () => {
  it('imports a liquid with its Tracked Nutrients converted to catalog units and its serving size', () => {
    const tracked = ['energy', 'protein', 'fat', 'carbohydrates', 'calcium', 'sodium'] as const;

    const draft = toFoodDraft(milk.product, [...tracked], 'de');

    expect(draft).toEqual({
      name: 'Haltbare Milch 3,5% Fett',
      baseUnit: 'ml',
      per100: { energy: 64, protein: 3.5, fat: 3.5, carbohydrates: 4.7, calcium: 120, sodium: 52 },
      servings: [{ name: '1 serving', amount: 100 }],
      barcode: '4008452027602',
      source: 'openFoodFacts',
    });
  });

  it('leaves Tracked Nutrients the product lacks absent and skips an unreadable serving size', () => {
    const draft = toFoodDraft(nutella.product, ['energy', 'calcium'], 'en');

    expect(draft.baseUnit).toBe('g');
    expect(draft.per100).toEqual({ energy: 539 });
    expect(draft.servings).toEqual([]);
  });

  it('takes a serving size given in grams', () => {
    const draft = toFoodDraft(ritterSport.product, ['protein'], 'de');

    expect(draft.servings).toEqual([{ name: '1 Cube', amount: 6.52 }]);
  });

  it('names a serving by its amount when the product has no serving size text', () => {
    const product = { code: '1', product_quantity_unit: 'g', serving_quantity: '30', serving_quantity_unit: 'g' };

    const draft = toFoodDraft(product, [], 'en');

    expect(draft.servings).toEqual([{ name: '30 g', amount: 30 }]);
  });

  it('derives energy in kcal from kJ when kcal is missing', () => {
    const nutriments = { 'energy-kj_100g': 2092 };
    const product = { code: '1', nutriments };

    const draft = toFoodDraft(product, ['energy'], 'en');

    expect(draft.per100).toEqual({ energy: 500 });
  });
});

describe('productName', () => {
  it('prefers the name in the UI language over the main language name', () => {
    expect(productName(ritterSport.product, 'de')).toBe('Marzipan');
    expect(productName(ritterSport.product, 'en')).toBe('Marzipane chocolate');
  });

  it('falls back to the generic name in the UI language, then to the main language name', () => {
    const withGenericName = { code: '1', product_name: 'Hagelslag', product_name_de: '', generic_name_de: 'Schokostreusel' };
    const withoutGermanNames = { code: '2', product_name: 'Hagelslag' };

    expect(productName(withGenericName, 'de')).toBe('Schokostreusel');
    expect(productName(withoutGermanNames, 'de')).toBe('Hagelslag');
  });
});

describe('fillGaps', () => {
  it('fills only absent Tracked Nutrients and leaves those the product lacks missing', () => {
    const edited: Food = {
      id: 'milk',
      name: 'My Milk',
      baseUnit: 'ml',
      per100: { energy: 70, fat: 3.8 },
      servings: [],
      barcode: '4008452027602',
      source: 'openFoodFacts',
    };

    const filled = fillGaps(edited, milk.product, ['energy', 'fat', 'protein', 'calcium', 'iron']);

    expect(filled).toEqual({ ...edited, per100: { energy: 70, fat: 3.8, protein: 3.5, calcium: 120 } });
  });
});
