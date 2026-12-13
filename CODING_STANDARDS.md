# Coding standards

## UI: reuse the shared building blocks

UI code reuses the shared building blocks below.
When a block almost fits, extend the block itself, so every screen gains the change.
A review flags a change that rebuilds a block in a component, such as an inline SVG, a copied button style or a hand-made dialog.

| Building block | What it is for | Where it lives |
| --- | --- | --- |
| `Icon` | Every icon, by name; a new icon is a new path in its `paths` map. | `src/ui/Icon.svelte` |
| Button variants `primary`, `destructive`, `close`, `add`, `remove` | The main action, a deleting action, the round close button in a header, the round "+" next to a section heading, and the square trash button that removes one item from a list in a form. | `button.primary`, `button.destructive`, `button.close`, `button.add`, `button.remove` in `src/ui/app.css` |
| Icon button row | A row of equal-width buttons, each an `Icon` above its label, such as the actions above a search: `<p class="icon-buttons">` with a `<button>` per action; a caller may add its own buttons to the row. | `p.icon-buttons` in `src/ui/app.css` |
| Card fieldset | A titled group of form fields: `<fieldset class="card">` with a `<legend>`. | `fieldset.card` in `src/ui/app.css` |
| Row list | A rounded list of tappable rows: `<ul class="rows">` with a `<button>` per `<li>`. | `ul.rows` in `src/ui/app.css` |
| List page | A page with a sticky search bar above a row list: `<main class="list-page">` with `.search-bar`. | `main.list-page` in `src/ui/app.css` |
| `FullScreenPage` | An editor that takes over the screen, with title, close button, bottom action bar and danger zone; the phone's back button cancels it, and an editor passes its `session` (with a `deleteLabel`): while the session is dirty, cancelling asks before discarding changes, the browser's own question included on a reload, and a saved item offers its `DeleteAction` in the danger zone. In the action bar, the `primary` button takes the width the other buttons leave. | `src/ui/FullScreenPage.svelte`, its action bar `div.action-bar` in `src/ui/app.css` |
| `editorSession` | An editor over a saved item or a Draft: the editor passes a getter of the item it opens, its Draft rule and the store's save and delete, and builds its fields from `session.initial`, the snapshot the session took; the session goes to `FullScreenPage`, and gives the form its `onsubmit={session.save}`. Storage writes return `Written` (`src/storage/written.ts`): `{ ok: true, value }`, or `{ ok: false, refusal }` with the reason, such as a Recipe cycle or the Recipes that still use an item; a refused save keeps the editor open with its reason in `session.refusal`, a refused delete lists the Recipes; `session.saveWith(store)` stores the Draft another way, such as a Meal as a Recipe. | `src/ui/editorSession.svelte.ts` |
| `EntryFields` | The fields of an Entry in an editor: the caller's amount field, passed as the `amount` snippet, above the time and the Occasion. | `src/ui/EntryFields.svelte` |
| `DeleteAction` | The delete button in an editor's danger zone for its `editorSession`, which `FullScreenPage` shows when `session.saved`; when Recipes still use the item, it lists them instead of deleting. | `src/ui/DeleteAction.svelte` |
| `Finder` | Every search for Foods or Recipes, with barcode scan and Open Food Facts for Foods; its `mode` says what it finds and where: `foods` and `recipes` for a tab's list, `pickFood` and `pickFoodOrRecipe` for a full-screen picker that also offers a new Food and saves a Draft before picking it. | `src/ui/Finder.svelte` |
| Amount list | An editor's list of Portions or Ingredients with an amount each: the editor opens `amountList(items, portionAmounts \| ingredientAmounts)` and reads its `items` (`undefined` while an amount is invalid); `<AmountList list>` is the list's fieldset inside the editor's form and opens the `Finder` as a hosted page on top of the editor. | `src/ui/amountList.svelte.ts`, `src/ui/AmountList.svelte`, kinds in `src/domain/amountList.ts` |
| `AmountField` | The quantity and Unit of one amount, over the `Units` it is entered in. | `src/ui/AmountField.svelte` |
| Read models | Stored data a component shows, kept current after every write: `const day = $derived(watchDay(selectedDay))`, read as the store `$day`; also `watchTargetsOn`, `watchFoodSearch`, `watchRecipeSearch`, `watchCatalog`, `watchSettings`. Dexie stays inside `src/storage`; the linter refuses it elsewhere, so writes go through the write functions of `src/storage/db.ts`, each returning `Written`, even where one forwards a single table call. | `src/storage/readModels.ts` |
| `liveCatalog` | The one lookup of stored Foods and Recipes and a Food's Servings in editors, live while read. | `src/ui/catalog.svelte.ts` |
| `currentSettings` | The Settings, read where they are used instead of passed down as props. | `src/ui/settings.svelte.ts` |
| `Fab` | The round "+" button at the bottom right of a tab page for its main add action; hidden while a page or sheet is open. | `src/ui/Fab.svelte` |
| `BottomSheet` | A modal that slides up from the bottom and closes by swipe, backdrop, close button or the phone's back button. | `src/ui/BottomSheet.svelte` |
| Page stack | The order of the open pages and sheets, what the back button closes, modality and the discard question; `FullScreenPage` and `BottomSheet` open their layer on it, and tab chrome reads `pageStack().modal` (a page is open) or `covered` (a page or sheet is open) instead of a CSS selector. A page opened from inside another page's form goes through `pageStack().host(snippet)`: App renders it on top, outside that form, while the page underneath stays mounted and keeps its unsaved state. Tests drive it through `memoryBackButton()`. | `src/ui/pageStack.svelte.ts`, its `BackButton` seam in `src/ui/backButton.ts` |
| `NutrientSwatch` | The colour of a Macronutrient: a dot before a Nutrient's name where no bar shows the colour, and `nutrientColour` for anything else drawn in that colour, such as a bar. | `src/ui/NutrientSwatch.svelte` |
| Design tokens | Colours, fonts, text sizes, spacings, radii and the tap-target size. | `:root` in `src/ui/app.css` |
| `tCount` | A message that changes with a count, singular or plural. | `src/i18n/i18n.svelte.ts` |
