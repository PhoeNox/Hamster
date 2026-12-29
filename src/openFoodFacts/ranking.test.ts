import { describe, expect, it } from 'vitest';
import { rankHits, shownHits, type SearchHit } from './ranking';

function hit(code: string, score: number, scans?: number): SearchHit {
  return { code, product_name: `Product ${code}`, _score: score, unique_scans_n: scans };
}

function codesOf(hits: SearchHit[]): string[] {
  const ranked = rankHits(hits, 'de');
  return ranked.map((product) => product.code);
}

describe('rankHits', () => {
  it('ranks a more often scanned product first, unless another is clearly more relevant', () => {
    const rare = hit('rare', 12, 1);
    const unscanned = hit('unscanned', 12);
    const popular = hit('popular', 11, 40);
    const exact = hit('exact', 30, 2);

    expect(codesOf([rare, unscanned, popular, exact])).toEqual(['exact', 'popular', 'rare', 'unscanned']);
  });

  it('leaves out products without any name', () => {
    const named = hit('named', 10);
    const nameless: SearchHit = { code: 'nameless', product_name: ' ', _score: 20 };

    expect(codesOf([named, nameless])).toEqual(['named']);
  });

  it(`keeps the best ${shownHits}`, () => {
    const hits = Array.from({ length: shownHits + 1 }, (_, index) => hit(`${index}`, index + 1));

    const codes = codesOf(hits);

    expect(codes).toHaveLength(shownHits);
    expect(codes).not.toContain('0');
  });
});
