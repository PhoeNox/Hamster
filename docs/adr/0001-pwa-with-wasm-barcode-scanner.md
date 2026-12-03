# PWA with a WASM barcode scanner

The app is a Progressive Web App (TypeScript, Svelte 5, Vite) hosted on GitHub Pages rather than a native Android app, because a single static web build is enough for a personal tracker and needs no store or signing.
Barcodes are decoded by a JS/WASM library (e.g. `zxing-wasm`) instead of the browser's `BarcodeDetector` API, because on Android that API depends on Google Play Services, which de-Googled systems such as /e/OS lack.

## Considered Options

- Native Android (Kotlin/Compose): best device integration, but separate toolchain and distribution for one user.
- `BarcodeDetector`: no extra dependency, but silently unavailable without Google Play Services.
