# Navigation without URLs: tab trail in memory, one guard history entry

The back button retraces the visited tabs, but the app has no URLs and no router: the trail of tab switches lives in memory, and the browser history holds a single guard entry that catches the back button (`src/ui/historyGuard.ts`).
Back closes the topmost layer (sheet, then page, then one tab step); with an empty trail it closes the app.
The Page stack (`src/ui/pageStack.svelte.ts`) holds these rules: the tab trail, the open pages and sheets in their order, modality and the discard question; it reaches the browser history only through the `BackButton` seam in `src/ui/backButton.ts`.
Every start and reload opens Day on today.

## Considered Options

- An own hash router with a URL per tab, day and nested page was decided first and then rejected.
  It only bought deep links and reload restoration, which an installed single-user app hardly needs, at the cost of a URL scheme, handling of unknown or deleted ids, restoring stacked pages on reload, forward navigation and history entries pointing at closed pages.
- `svelte-spa-router` maps one route to one component and its guards run after the hash changed, so it can neither stack pages that keep their unsaved state nor stop a back press for the discard question.

## Consequences

- A page opened from within another page, such as the Amount list's picker, is hosted by App through the Page stack, outside the opener's form; the opener stays mounted underneath, hidden, and keeps its unsaved state.
- Pages stay modal (the tab bar is hidden while one is open, and the Page stack refuses a tab switch), so a tab switch never has to close pages.
- A guard entry left over from before a reload is recognised by a marker in `history.state` and removed on start.
- The browser's Forward button can land on a guard entry the app has already left; it runs no back handler there, and the app adopts the entry as its guard or leaves it again.
