import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { memoryBackButton } from './backButton';
import { createPageStack } from './pageStack.svelte';

function start() {
  const button = memoryBackButton();
  return { button, stack: createPageStack(button) };
}

describe('back', () => {
  it('retraces the visited tabs, then leaves the app', () => {
    const { button, stack } = start();
    for (const tab of ['foods', 'recipes', 'foods', 'settings'] as const) stack.switchTab(tab);

    const visited = [];
    while (button.press()) visited.push(stack.tab);

    expect(visited).toEqual(['foods', 'recipes', 'foods', 'day']);
  });

  it('closes a page before it steps back in the tab trail', () => {
    const { button, stack } = start();
    stack.switchTab('foods');
    const page = stack.openPage(() => page.close());

    button.press();
    expect(stack.modal).toBe(false);
    expect(stack.tab).toBe('foods');

    button.press();
    expect(stack.tab).toBe('day');
    expect(button.press()).toBe(false);
  });

  it('closes the page opened last first', () => {
    const { button, stack } = start();
    const closed: string[] = [];
    stack.openPage(() => closed.push('editor'));
    stack.openPage(() => closed.push('scanner'));

    button.press();

    expect(closed).toEqual(['scanner']);
  });

  it('closes a sheet before any page, since sheets lie above pages', () => {
    const { button, stack } = start();
    const closed: string[] = [];
    stack.openPage(() => closed.push('editor'));
    stack.openSheet(() => closed.push('sheet'));
    stack.openPage(() => closed.push('scanner'));

    button.press();

    expect(closed).toEqual(['sheet']);
  });

  it('leaves the app once the last page is closed and no tab step is left', () => {
    const { button, stack } = start();
    const page = stack.openPage(() => {});
    page.close();

    expect(button.press()).toBe(false);
  });
});

describe('a page', () => {
  it('is modal: no tab switch while it is open', () => {
    const { stack } = start();
    const page = stack.openPage(() => {});

    expect(stack.modal).toBe(true);
    expect(() => stack.switchTab('foods')).toThrow();

    page.close();
    expect(stack.modal).toBe(false);
    stack.switchTab('foods');
    expect(stack.tab).toBe('foods');
  });

  it('covers the tab, like a sheet does', () => {
    const { stack } = start();
    expect(stack.covered).toBe(false);

    const sheet = stack.openSheet(() => {});
    expect(stack.covered).toBe(true);
    expect(stack.modal).toBe(false);

    sheet.close();
    expect(stack.covered).toBe(false);
  });
});

describe('a hosted page', () => {
  function content(name: string) {
    return createRawSnippet(() => ({ render: () => `<p>${name}</p>` }));
  }

  it('is shown above its opener, which stays mounted underneath, until it is closed', () => {
    const { stack } = start();
    expect(stack.hosted).toEqual([]);

    const picker = content('picker');
    const hosted = stack.host(picker);
    expect(stack.hosted.map((page) => page.content)).toEqual([picker]);

    hosted.close();
    expect(stack.hosted).toEqual([]);
  });

  it('is shown in the order hosted, the one hosted last on top', () => {
    const { stack } = start();
    const picker = content('picker');
    const scanner = content('scanner');
    const first = stack.host(picker);
    stack.host(scanner);

    expect(stack.hosted.map((page) => page.content)).toEqual([picker, scanner]);

    first.close();
    expect(stack.hosted.map((page) => page.content)).toEqual([scanner]);
  });

  it('puts nothing on the stack, leaving back and modality to the page its content opens', () => {
    const { button, stack } = start();

    stack.host(content('picker'));

    expect(stack.modal).toBe(false);
    expect(stack.covered).toBe(false);
    expect(button.press()).toBe(false);
  });
});

describe('pages and sheets', () => {
  it('load without a window, which only the app hands them through its Page stack', async () => {
    expect(globalThis).not.toHaveProperty('window');

    await expect(import('./FullScreenPage.svelte')).resolves.toBeDefined();
    await expect(import('./BottomSheet.svelte')).resolves.toBeDefined();
  });
});

describe('the discard question', () => {
  function openEditor() {
    const { button, stack } = start();
    let cancelled = 0;
    const page = stack.openPage(() => cancelled++);
    return { button, page, cancelled: () => cancelled };
  }

  it('is not asked on back from a page without changes', () => {
    const { button, page, cancelled } = openEditor();

    button.press();

    expect(cancelled()).toBe(1);
    expect(page.askingToDiscard).toBe(false);
  });

  it('is asked on back from a page with unsaved changes, which stays open', () => {
    const { button, page, cancelled } = openEditor();
    page.dirty = true;

    button.press();

    expect(page.askingToDiscard).toBe(true);
    expect(cancelled()).toBe(0);
  });

  it('cancels the page on discard and keeps it on keep editing', () => {
    const { page, cancelled } = openEditor();
    page.dirty = true;

    page.cancel();
    page.keepEditing();
    expect(page.askingToDiscard).toBe(false);
    expect(cancelled()).toBe(0);

    page.cancel();
    page.discard();
    expect(cancelled()).toBe(1);
  });

  it('lets the browser ask before a reload while a page has unsaved changes', () => {
    const { button, page } = openEditor();
    expect(button.warns).toBe(false);

    page.dirty = true;
    expect(button.warns).toBe(true);

    page.dirty = false;
    expect(button.warns).toBe(false);

    page.dirty = true;
    page.close();
    expect(button.warns).toBe(false);
  });
});
