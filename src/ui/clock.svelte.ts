import { addDays, dayOf } from '../domain/diary';

let current = $state('');
let midnightTimer: ReturnType<typeof setTimeout> | undefined;

// Timers stall while a phone sleeps, so a page coming back into view re-reads the date as well.
function refresh() {
  const now = new Date();
  current = dayOf(now);
  const nextMidnight = Date.parse(`${addDays(current, 1)}T00:00`);
  clearTimeout(midnightTimer);
  midnightTimer = setTimeout(refresh, nextMidnight - now.getTime());
}

refresh();
document.addEventListener('visibilitychange', refresh);

export function today(): string {
  return current;
}
