import { describe, expect, it, vi } from 'vitest';
import { createHistoryGuard } from './historyGuard';

// A browser history of one document: back fires popstate a task later; going back past the first entry closes the app.
function fakeBrowser(...states: unknown[]) {
  let entries = states.length > 0 ? states : [null];
  let index = entries.length - 1;
  const window = new EventTarget();
  const browser = {
    window,
    closed: false,
    history: {
      get state() {
        return entries[index];
      },
      pushState(state: unknown) {
        entries = [...entries.slice(0, index + 1), state];
        index++;
      },
      back() {
        setTimeout(() => {
          if (index === 0) {
            browser.closed = true;
            return;
          }
          index--;
          window.dispatchEvent(new Event('popstate'));
        });
      },
      forward() {
        setTimeout(() => {
          if (index === entries.length - 1) return;
          index++;
          window.dispatchEvent(new Event('popstate'));
        });
      },
    },
    get length() {
      return index + 1;
    },
    // The user presses the phone's back button and the app gets the time to react.
    async pressBack() {
      browser.history.back();
      await settle();
    },
    async pressForward() {
      browser.history.forward();
      await settle();
    },
  };
  return browser;
}

type FakeBrowser = ReturnType<typeof fakeBrowser>;

function start(...states: unknown[]) {
  const browser = fakeBrowser(...states);
  return { browser, ...createHistoryGuard(browser.history, browser.window) };
}

function settle() {
  return new Promise((resolve) => setTimeout(resolve));
}

describe('onBack', () => {
  it('lets the back button call the most recent handler', async () => {
    const { browser, onBack } = start();
    const first = vi.fn();
    const second = vi.fn();
    onBack(first);
    onBack(second);
    await settle();

    await browser.pressBack();

    expect(second).toHaveBeenCalledOnce();
    expect(first).not.toHaveBeenCalled();
    expect(browser.closed).toBe(false);
  });

  it('leaves no guard once the last handler is gone, so back closes the app', async () => {
    const { browser, onBack } = start();
    const unregister = onBack(() => {});
    await settle();
    unregister();
    await settle();

    await browser.pressBack();

    expect(browser.closed).toBe(true);
  });
});

describe('forward onto a guard the app has left', () => {
  it('runs no handler and goes back off the guard', async () => {
    const { browser, onBack } = start();
    const handler = vi.fn(() => unregister());
    const unregister = onBack(handler);
    await settle();
    await browser.pressBack();

    await browser.pressForward();
    await browser.pressBack();

    expect(handler).toHaveBeenCalledOnce();
    expect(browser.closed).toBe(true);
  });
});

describe('a guard left over from before a reload', () => {
  async function reloadOnGuard() {
    const before = start();
    before.onBack(() => {});
    await settle();
    const reloaded = start(null, before.browser.history.state);
    await settle();
    return reloaded;
  }

  it('is removed on start, so the first back press closes the app', async () => {
    const { browser } = await reloadOnGuard();

    await browser.pressBack();

    expect(browser.closed).toBe(true);
  });

  it('is left again after a forward onto it', async () => {
    const { browser } = await reloadOnGuard();

    await browser.pressForward();
    await browser.pressBack();

    expect(browser.closed).toBe(true);
  });

  it('is replaced by one fresh guard when a handler registers', async () => {
    const { browser, onBack } = await reloadOnGuard();
    const handler = vi.fn();
    onBack(handler);
    await settle();

    expect(browser.length).toBe(2);
    await browser.pressBack();
    expect(handler).toHaveBeenCalledOnce();
  });

  it('waits for its removal before a handler registered right at start pushes a fresh guard', async () => {
    const before = start();
    before.onBack(() => {});
    await settle();
    const { browser, onBack } = start(null, before.browser.history.state);
    const handler = vi.fn();
    onBack(handler);
    await settle();
    await settle();

    expect(browser.length).toBe(2);
    expect(handler).not.toHaveBeenCalled();
    await browser.pressBack();
    expect(handler).toHaveBeenCalledOnce();
  });
});

describe('warnBeforeUnload', () => {
  function unload(browser: FakeBrowser) {
    const event = new Event('beforeunload', { cancelable: true });
    // Like BeforeUnloadEvent, whose returnValue is a plain field rather than Event's mirror of the cancel flag.
    Object.defineProperty(event, 'returnValue', { value: '', writable: true });
    browser.window.dispatchEvent(event);
    return event;
  }

  it('makes the browser warn before a reload while registered', () => {
    const { browser, warnBeforeUnload } = start();
    warnBeforeUnload();

    const event = unload(browser);

    expect(event.defaultPrevented).toBe(true);
    expect(event.returnValue).toBe(true);
  });

  it('lets the page unload without a warning once unregistered', () => {
    const { browser, warnBeforeUnload } = start();
    const stop = warnBeforeUnload();
    stop();

    expect(unload(browser).defaultPrevented).toBe(false);
  });

  it('keeps warning while another registration remains', () => {
    const { browser, warnBeforeUnload } = start();
    warnBeforeUnload();
    const stop = warnBeforeUnload();
    stop();

    expect(unload(browser).defaultPrevented).toBe(true);
  });
});
