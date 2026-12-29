import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Food } from '../domain/foods';
import { saveFood } from '../storage/db';
import nutella from './fixtures/nutella-solid.json';
import { resolveBarcode } from './resolve';

const jsonHeaders = { 'content-type': 'application/json' };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('resolveBarcode', () => {
  it('picks a stored Food without asking Open Food Facts', async () => {
    const stored: Food = {
      id: 'oats',
      name: 'Oats',
      baseUnit: 'g',
      per100: { energy: 370 },
      servings: [],
      barcode: '4000000000001',
      source: 'custom',
    };
    await saveFood(stored);
    const fetchProduct = vi.fn();
    vi.stubGlobal('fetch', fetchProduct);

    const resolution = await resolveBarcode('4000000000001', ['energy'], 'en');

    expect(resolution).toEqual({ kind: 'stored', food: stored });
    expect(fetchProduct).not.toHaveBeenCalled();
  });

  it('imports a product Open Food Facts knows as an Imported Food draft', async () => {
    const body = JSON.stringify(nutella);
    const response = new Response(body, { headers: jsonHeaders });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    const resolution = await resolveBarcode(nutella.code, ['energy'], 'en');

    expect(resolution).toMatchObject({ kind: 'imported', draft: { barcode: nutella.code, source: 'openFoodFacts' } });
  });

  it('names the draft as the search hit showed the product, not as its record names it', async () => {
    const body = JSON.stringify(nutella);
    const response = new Response(body, { headers: jsonHeaders });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    const resolution = await resolveBarcode(nutella.code, ['energy'], 'en', 'Nutella hazelnut spread');

    expect(resolution).toMatchObject({ kind: 'imported', draft: { name: 'Nutella hazelnut spread' } });
  });

  it('reports a barcode Open Food Facts does not know as unknown', async () => {
    const response = new Response('{"status":"failure"}', { status: 404, headers: jsonHeaders });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    const resolution = await resolveBarcode('4000000000002', ['energy'], 'en');

    expect(resolution).toEqual({ kind: 'unknown' });
  });

  it('reports an overload page as failed', async () => {
    const response = new Response('<html>Overloaded</html>', { headers: { 'content-type': 'text/html' } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const resolution = await resolveBarcode('4000000000003', ['energy'], 'en');

    expect(resolution).toEqual({ kind: 'failed' });
  });
});
