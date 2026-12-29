import type { Language } from '../domain/settings';
import type { OffProduct } from './mapping';
import { rankHits } from './ranking';
import { version } from '../../package.json';

const productFields = [
  'code',
  'product_name',
  'product_name_en',
  'product_name_de',
  'generic_name',
  'generic_name_en',
  'generic_name_de',
  'quantity',
  'product_quantity_unit',
  'serving_size',
  'serving_quantity',
  'serving_quantity_unit',
  'nutriments',
];
const searchFields = [
  'code',
  'product_name',
  'product_name_en',
  'product_name_de',
  'generic_name',
  'generic_name_en',
  'generic_name_de',
  'quantity',
  'unique_scans_n',
];

// Pinned to v3: from v3.5 on, `nutriments` is empty in favour of a new `nutrition` structure.
export async function fetchByBarcode(barcode: string): Promise<OffProduct | undefined> {
  const url = new URL(`https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(barcode)}`);
  url.searchParams.set('fields', productFields.join(','));
  const headers = { 'X-User-Agent': `Hamster/${version}` };
  const response = await fetch(url, { headers });
  if (response.status === 404) return undefined;
  const body = await jsonOf(response);
  return body.product;
}

// Search-a-licious returns only reduced nutriments, so an import fetches the product by barcode.
// It ranks by relevance alone, so the hits are ranked here.
export async function searchByName(query: string, language: Language): Promise<OffProduct[]> {
  const url = new URL('https://search.openfoodfacts.org/search');
  url.searchParams.set('q', `(${query}) AND states_tags:"en:nutrition-facts-completed"`);
  url.searchParams.set('langs', `${language},en`);
  url.searchParams.set('page_size', '100');
  url.searchParams.set('fields', searchFields.join(','));
  const response = await fetch(url);
  const body = await jsonOf(response);
  return rankHits(body.hits, language);
}

async function jsonOf(response: Response) {
  // Overload pages arrive as HTML, sometimes with status 200.
  const isJson = response.headers.get('content-type')?.includes('json');
  if (!response.ok || !isJson) throw new Error(`Open Food Facts answered ${response.status}`);
  return response.json();
}
