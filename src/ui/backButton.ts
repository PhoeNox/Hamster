// An installed PWA closes when the phone's back button finds no history entry of its own.
// While any handler is registered, one guard entry catches the back button for the most recent handler.

const handlers: (() => void)[] = [];
let guarded = false;
let ignoringNextPop = false;
let syncQueued = false;

window.addEventListener('popstate', () => {
  if (ignoringNextPop) {
    ignoringNextPop = false;
    return;
  }
  guarded = false;
  handlers.at(-1)?.();
  queueSync();
});

export function onBack(handler: () => void): () => void {
  handlers.push(handler);
  queueSync();
  return () => {
    const index = handlers.indexOf(handler);
    handlers.splice(index, 1);
    queueSync();
  };
}

// Deferred so that one screen replacing another does not drop and re-push the guard.
function queueSync() {
  if (syncQueued) return;
  syncQueued = true;
  queueMicrotask(syncGuard);
}

function syncGuard() {
  syncQueued = false;
  if (handlers.length > 0 && !guarded) {
    history.pushState(null, '');
    guarded = true;
  } else if (handlers.length === 0 && guarded) {
    guarded = false;
    ignoringNextPop = true;
    history.back();
  }
}
