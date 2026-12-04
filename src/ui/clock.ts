import { dayOf } from '../domain/diary';

export function today(): string {
  const now = new Date();
  return dayOf(now);
}
