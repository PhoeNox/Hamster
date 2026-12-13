import { createContext } from 'svelte';
import type { BackButton } from './backButton';
import type { Tab } from './TabBar.svelte';
import { startTrail, stepBack, switchTab } from './tabTrail';

// Which tab, pages and sheets the app shows on top of each other, and what the phone's back button closes.
// Sheets lie above pages, since a sheet's dialog sits in the browser's top layer; within each kind the one opened last lies on top.
// Back closes the top layer; with none open it steps back in the tab trail, and with an empty trail it leaves the app.
// A page is modal: the tabs cannot be switched while one is open, so a tab switch never has to close pages.
// See docs/adr/0005-navigation-without-urls.md.

export interface PageStack {
  readonly tab: Tab;
  /** A page is open, so the tab bar is hidden. */
  readonly modal: boolean;
  /** A page or sheet is open over the tab. */
  readonly covered: boolean;
  /** Throws while a page is open. */
  switchTab(tab: Tab): void;
  /** Opens a page above the open pages; back cancels it like its close button. */
  openPage(onCancel: () => void): Page;
  /** Opens a sheet above every page; back calls `onBack`. */
  openSheet(onBack: () => void): Layer;
}

/** A page or sheet on the stack, until it is closed. */
export interface Layer {
  /** Takes the layer off the stack, once its component is gone. */
  close(): void;
}

export interface Page extends Layer {
  /** Unsaved changes: cancelling asks first, and so does the browser on a reload. */
  dirty: boolean;
  /** Whether the page asks to discard its unsaved changes. */
  readonly askingToDiscard: boolean;
  /** The close button and back: asks first when dirty, else calls `onCancel`. */
  cancel(): void;
  discard(): void;
  keepEditing(): void;
}

/** The app's Page stack, provided by App and read by pages, sheets and tab chrome. */
export const [pageStack, providePageStack] = createContext<PageStack>();

interface Entry {
  kind: 'page' | 'sheet';
  back: () => void;
  dirty: boolean;
}

export function createPageStack(backButton: BackButton): PageStack {
  let trail = $state.raw(startTrail('day'));
  let layers = $state.raw<Entry[]>([]);
  let stopBack: (() => void) | undefined;
  let stopWarning: (() => void) | undefined;

  const modal = $derived(layers.some((layer) => layer.kind === 'page'));

  function top(): Entry | undefined {
    return layers.findLast((layer) => layer.kind === 'sheet') ?? layers.at(-1);
  }

  function back() {
    const layer = top();
    if (layer) {
      layer.back();
      return;
    }
    const previous = stepBack(trail);
    if (previous) trail = previous;
    sync();
  }

  // Keeps one back handler registered while back has anything to close or retrace,
  // and the browser's own question while a page has unsaved changes.
  function sync() {
    const catchesBack = layers.length > 0 || stepBack(trail) !== undefined;
    if (catchesBack && !stopBack) {
      stopBack = backButton.onBack(back);
    } else if (!catchesBack && stopBack) {
      stopBack();
      stopBack = undefined;
    }

    const unsaved = layers.some((layer) => layer.dirty);
    if (unsaved && !stopWarning) {
      stopWarning = backButton.warnBeforeUnload();
    } else if (!unsaved && stopWarning) {
      stopWarning();
      stopWarning = undefined;
    }
  }

  function open(entry: Entry): Layer {
    layers = [...layers, entry];
    sync();
    return {
      close() {
        layers = layers.filter((layer) => layer !== entry);
        sync();
      },
    };
  }

  function openPage(onCancel: () => void): Page {
    let askingToDiscard = $state(false);
    const entry: Entry = { kind: 'page', back: cancel, dirty: false };
    const { close } = open(entry);

    function cancel() {
      if (entry.dirty) askingToDiscard = true;
      else onCancel();
    }

    return {
      close,
      cancel,
      get dirty() {
        return entry.dirty;
      },
      set dirty(dirty) {
        entry.dirty = dirty;
        sync();
      },
      get askingToDiscard() {
        return askingToDiscard;
      },
      discard: () => onCancel(),
      keepEditing() {
        askingToDiscard = false;
      },
    };
  }

  return {
    get tab() {
      return trail.current;
    },

    get modal() {
      return modal;
    },

    get covered() {
      return layers.length > 0;
    },

    switchTab(tab) {
      if (modal) throw new Error('Switched tabs while a page is open');
      trail = switchTab(trail, tab);
      sync();
    },

    openPage,

    openSheet(onBack) {
      return open({ kind: 'sheet', back: onBack, dirty: false });
    },
  };
}
