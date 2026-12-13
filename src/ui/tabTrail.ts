import type { Tab } from './TabBar.svelte';

// Lets the back button retrace tab switches; pages, sheets and day changes are no steps of the trail.

export interface TabTrail {
  readonly current: Tab;
  readonly previous: readonly Tab[];
}

export function startTrail(tab: Tab): TabTrail {
  return { current: tab, previous: [] };
}

export function switchTab(trail: TabTrail, tab: Tab): TabTrail {
  if (tab === trail.current) return trail;
  return { current: tab, previous: [...trail.previous, trail.current] };
}

export function stepBack(trail: TabTrail): TabTrail | undefined {
  const current = trail.previous.at(-1);
  if (current === undefined) return undefined;
  return { current, previous: trail.previous.slice(0, -1) };
}
