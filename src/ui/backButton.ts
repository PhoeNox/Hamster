import { createHistoryGuard } from './historyGuard';

/** The phone's back button and the browser's "leave page?" question, as the Page stack uses them. */
export interface BackButton {
  /** While a handler is registered, the back button calls the most recent one instead of leaving the app. */
  onBack(handler: () => void): () => void;
  /** While registered, a reload or closing the tab asks first. */
  warnBeforeUnload(): () => void;
}

/** The back button of the browser this app runs in, through one guard entry in its history. */
export function browserBackButton(): BackButton {
  return createHistoryGuard(window.history, window);
}

/** A back button in memory, pressed by tests. */
export function memoryBackButton() {
  const handlers: (() => void)[] = [];
  let warnings = 0;

  return {
    onBack(handler: () => void) {
      handlers.push(handler);
      return () => {
        handlers.splice(handlers.indexOf(handler), 1);
      };
    },

    warnBeforeUnload() {
      warnings++;
      return () => {
        warnings--;
      };
    },

    /** Presses the back button; false when no handler caught it, so it left the app. */
    press(): boolean {
      const handler = handlers.at(-1);
      handler?.();
      return handler !== undefined;
    },

    /** Whether a reload or closing the tab would ask first. */
    get warns(): boolean {
      return warnings > 0;
    },
  };
}
