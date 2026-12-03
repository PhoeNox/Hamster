import { describe, expect, it } from 'vitest';
import { addDays, dayOf } from './diary';

describe('addDays', () => {
  it('pages across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('dayOf', () => {
  it('is the local calendar date', () => {
    const lateEvening = new Date(2026, 11, 3, 23, 59);
    expect(dayOf(lateEvening)).toBe('2026-12-03');
  });
});
