import type { Settings } from '../domain/settings';
import { watchSettings } from '../storage/readModels';

let current = $state.raw<Settings>();

// One subscription for the app's lifetime: every screen reads the same Settings instead of having them passed down.
const liveSettings = watchSettings(navigator.languages);
liveSettings.subscribe((settings) => (current = settings));

export function settingsLoaded(): boolean {
  return current !== undefined;
}

export function currentSettings(): Settings {
  if (!current) throw new Error('Read the Settings before they were loaded');
  return current;
}
