// An installed PWA closes when the phone's back button finds no history entry of its own.
// While any handler is registered, one guard entry above the app's own entry catches the back button for the most recent handler.
// See docs/adr/0005-navigation-without-urls.md.

type HistoryApi = Pick<History, 'state' | 'pushState' | 'back'>;

// Marks the guard entry, so a guard left over from before a reload is recognised on start.
const guardState = { hamsterGuard: true };

function isGuard(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'hamsterGuard' in state;
}

export function createHistoryGuard(history: HistoryApi, events: EventTarget) {
  const handlers: (() => void)[] = [];
  let unsavedChanges = 0;
  let guarded = false;
  // Set while the app's own history.back() has yet to arrive as popstate; no guard is pushed meanwhile.
  let leavingGuard = false;
  let syncQueued = false;

  events.addEventListener('popstate', () => {
    if (leavingGuard) {
      leavingGuard = false;
    } else if (isGuard(history.state)) {
      // Forward onto a guard the app has left: adopt it instead of running a handler; syncGuard leaves it again when no handler needs it.
      guarded = true;
    } else {
      guarded = false;
      handlers.at(-1)?.();
    }
    queueSync();
  });

  events.addEventListener('beforeunload', (event) => {
    if (unsavedChanges === 0) return;
    event.preventDefault();
    // Older Chromium and Android WebViews ask only when returnValue is set.
    (event as BeforeUnloadEvent).returnValue = true;
  });

  if (isGuard(history.state)) leaveGuard();

  function leaveGuard() {
    guarded = false;
    leavingGuard = true;
    history.back();
  }

  // Deferred so that one screen replacing another does not drop and re-push the guard.
  function queueSync() {
    if (syncQueued) return;
    syncQueued = true;
    queueMicrotask(syncGuard);
  }

  function syncGuard() {
    syncQueued = false;
    if (leavingGuard) return;
    if (handlers.length > 0 && !guarded) {
      history.pushState(guardState, '');
      guarded = true;
    } else if (handlers.length === 0 && guarded) {
      leaveGuard();
    }
  }

  return {
    onBack(handler: () => void): () => void {
      handlers.push(handler);
      queueSync();
      return () => {
        handlers.splice(handlers.indexOf(handler), 1);
        queueSync();
      };
    },

    // While registered, a reload or closing the tab asks the browser's own "leave page?" question first.
    warnBeforeUnload(): () => void {
      unsavedChanges++;
      return () => {
        unsavedChanges--;
      };
    },
  };
}
