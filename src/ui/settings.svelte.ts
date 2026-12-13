import { liveQuery } from 'dexie';
import type { Settings } from '../domain/settings';
import { readSettings } from '../storage/db';

let current = $state.raw<Settings>();

// One subscription for the app's lifetime: every screen reads the same Settings instead of having them passed down.
liveQuery(() => readSettings(navigator.languages)).subscribe((settings) => (current = settings));

export function settingsLoaded(): boolean {
  return current !== undefined;
}

export function currentSettings(): Settings {
  if (!current) throw new Error('Read the Settings before they were loaded');
  return current;
}
