import { describe, expect, it } from 'vitest';
import type { Tab } from './TabBar.svelte';
import { startTrail, stepBack, switchTab, type TabTrail } from './tabTrail';

function walk(...tabs: Tab[]): TabTrail {
  return tabs.slice(1).reduce(switchTab, startTrail(tabs[0]));
}

describe('switchTab', () => {
  it('opens the selected tab', () => {
    expect(walk('day', 'foods').current).toBe('foods');
  });

  it('adds no step for the tab that is already open', () => {
    expect(walk('day', 'foods', 'foods')).toEqual(walk('day', 'foods'));
  });
});

function retrace(trail: TabTrail): Tab[] {
  const tabs: Tab[] = [];
  for (let step = stepBack(trail); step; step = stepBack(step)) tabs.push(step.current);
  return tabs;
}

describe('stepBack', () => {
  it('leaves nothing on a fresh trail', () => {
    expect(stepBack(startTrail('day'))).toBeUndefined();
  });

  it('returns to the tab before the switch', () => {
    expect(stepBack(walk('day', 'foods'))?.current).toBe('day');
  });

  it('retraces the visited tabs in reverse', () => {
    expect(retrace(walk('day', 'foods', 'recipes', 'settings'))).toEqual(['recipes', 'foods', 'day']);
  });

  it('keeps revisits', () => {
    expect(retrace(walk('day', 'foods', 'recipes', 'foods'))).toEqual(['recipes', 'foods', 'day']);
  });
});
