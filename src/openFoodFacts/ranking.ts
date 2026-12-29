import type { Language } from '../domain/settings';
import { hasName, type OffProduct } from './mapping';

export type SearchHit = OffProduct & { _score: number; unique_scans_n?: number };

export const shownHits = 20;

// Relevance alone ranks rarely scanned duplicates first, popularity alone ranks loosely matching products first.
export function rankHits(hits: SearchHit[], language: Language): OffProduct[] {
  const named = hits.filter((hit) => hasName(hit, language));
  const ranked = named.sort((a, b) => rank(b) - rank(a));
  return ranked.slice(0, shownHits);
}

function rank(hit: SearchHit): number {
  const scans = hit.unique_scans_n ?? 0;
  const popularity = 1 + Math.log10(1 + scans);
  return hit._score * popularity;
}
