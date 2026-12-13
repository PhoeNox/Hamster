import { describe, expect, it } from 'vitest';
import { findByBarcode, foodsToReload, knownValues, missingNutrients, filterByName, rescaleValues, type Food } from './foods';

function food(name: string): Food {
  return { id: name, name, baseUnit: 'g', per100: {}, servings: [], source: 'custom' };
}

describe('filterByName', () => {
  it('matches every query word anywhere in the name, ignoring case, sorted by name', () => {
    const foods = [food('Wholegrain Bread'), food('Bread rolls, wholegrain'), food('White bread'), food('Butter')];

    const found = filterByName(foods, ' WHOLEGRAIN bread ');

    const names = found.map((match) => match.name);
    expect(names).toEqual(['Bread rolls, wholegrain', 'Wholegrain Bread']);
  });

  it('lists all Foods for an empty query', () => {
    const foods = [food('Milk'), food('Butter')];

    const found = filterByName(foods, '');

    const names = found.map((match) => match.name);
    expect(names).toEqual(['Butter', 'Milk']);
  });
});

describe('knownValues', () => {
  it('drops empty values instead of storing 0', () => {
    const entered = { energy: 0, protein: null, fat: undefined, carbohydrates: 12.5 };

    expect(knownValues(entered)).toEqual({ energy: 0, carbohydrates: 12.5 });
  });
});

describe('rescaleValues', () => {
  it('turns values per Serving into values per 100', () => {
    const perEgg = { energy: 90, protein: 6.3 };

    expect(rescaleValues(perEgg, 60, 100)).toEqual({ energy: 150, protein: 10.5 });
  });

  it('keeps empty values empty', () => {
    const perEgg = { fat: null };

    expect(rescaleValues(perEgg, 60, 100)).toEqual({ fat: null });
  });

  it('rounds to 2 decimals', () => {
    const per100 = { protein: 12.6, fat: 9.53 };

    expect(rescaleValues(per100, 100, 55)).toEqual({ protein: 6.93, fat: 5.24 });
  });
});

describe('missingNutrients', () => {
  it('lists the Tracked Nutrients the Food has no value for, counting 0 as known', () => {
    const milk = { ...food('Milk'), per100: { energy: 64, fat: 0, sodium: 44 } };

    expect(missingNutrients(milk, ['energy', 'fat', 'protein', 'calcium'])).toEqual(['protein', 'calcium']);
  });
});

describe('foodsToReload', () => {
  it('picks Imported Foods missing at least one Tracked Nutrient', () => {
    const complete = { ...food('Complete'), per100: { energy: 64, calcium: 120 }, barcode: '1', source: 'openFoodFacts' as const };
    const withGap = { ...food('With Gap'), per100: { energy: 64 }, barcode: '2', source: 'openFoodFacts' as const };
    const custom = { ...food('Custom'), per100: { energy: 64 }, barcode: '3' };
    const foods = [complete, withGap, custom];

    expect(foodsToReload(foods, ['energy', 'calcium'])).toEqual([withGap]);
  });
});

describe('findByBarcode', () => {
  it('matches a scanned barcode the way Open Food Facts normalizes it', () => {
    const upcA = { ...food('Peanut Butter'), barcode: '0034000002405' };
    const ean8 = { ...food('Gum'), barcode: '40170725' };
    const foods = [food('No Barcode'), upcA, ean8];

    expect(findByBarcode(foods, '034000002405')).toBe(upcA);
    expect(findByBarcode(foods, '0000040170725')).toBe(ean8);
    expect(findByBarcode(foods, '4001234567890')).toBeUndefined();
  });
});
