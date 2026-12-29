<p align="center">
  <img src="public/icon.svg" alt="" width="96" height="96">
</p>

<h1 align="center">Hamster</h1>

<p align="center">
  A local-first food diary that sums up what you ate against your daily targets.<br>
  <a href="https://phoenox.github.io/Hamster/"><strong>Open the app</strong></a>
</p>

<p align="center">
  <img src="docs/screenshots/day-view.png" alt="Day view with Meals, Entries and totals against Daily Targets" width="320">
  &nbsp;&nbsp;
  <img src="docs/screenshots/recipe-editor.png" alt="Recipe editor with Ingredients and Nutrients per Serving" width="320">
</p>

## Features

- **Diary by day**: log Foods, Recipes or freely assembled Meals and page through past days.
- **Meals without Foods**: name a Meal and directly enter the Nutrients of everything eaten.
- **Another Serving**: change the Servings eaten of a logged Meal, and its Foods or Nutrients scale along.
- **Daily Targets**: set a minimum, a maximum or both per Nutrient and see at a glance what is below, within or above target.
- **Recipes**: combine Foods and other Recipes, state the yielded Servings and get Nutrients per Serving.
- **Open Food Facts**: search products or scan a barcode with the camera; imported Foods stay editable copies.
- **Honest totals**: missing values are counted and shown as incomplete instead of silently treated as zero.
- **Frozen history**: Entries keep the Nutrients they were logged with, so later corrections never rewrite the past; only missing values are filled in.
- **Your choice of Nutrients**: track energy and Macronutrients by default, or any of 30+ vitamins, minerals and fats.
- **English and German**.

## Private by design

Hamster has no backend and no account.
All data stays in your browser's IndexedDB; a JSON export and import in the settings serves as backup.
It installs as a Progressive Web App and works offline.
The barcode scanner decodes in WebAssembly, so it also runs on de-Googled Android systems without Google Play Services.

## Development

Requires Node.js 24; the screenshot tests also need Docker.

```sh
npm ci
npm run dev       # dev server at http://localhost:5173/Hamster/
npm run check     # lint, type-check and unit tests (the pre-commit hook runs it and npm run e2e on the staged files)
npm run build     # production build into dist/
```

Built with Svelte 5, TypeScript, Vite and Dexie.
Pushes to `main` deploy to GitHub Pages once CI passes.

### Screenshot tests

The screenshots above are approved snapshots of the Playwright tests in [`e2e/`](e2e/).
The tests import [sample data](e2e/sample-backup.json) through the app's own backup import, freeze the clock, and compare each screen pixel by pixel with its image in [`docs/screenshots/`](docs/screenshots/).
They run inside the official Playwright Docker image, so fonts and rendering match between your machine and CI.

```sh
npm run e2e           # compare against the approved screenshots
npm run e2e:approve   # accept the current rendering as the new screenshots
```

When a comparison fails, `playwright-report/` shows the expected, actual and diff images; in CI it is uploaded as an artifact.

## Documentation

- [`GLOSSARY.md`](GLOSSARY.md): the domain language, such as Food, Entry, Meal and Daily Target.
- [`docs/adr/`](docs/adr/): architecture decisions.

## License

[GPL-3.0](LICENSE)
