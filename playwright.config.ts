import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:5173/Hamster/';

export default defineConfig({
  testDir: 'e2e',
  snapshotPathTemplate: 'docs/screenshots/{arg}{ext}',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Pixel 7'],
    baseURL,
    locale: 'en-GB',
    timezoneId: 'Europe/Berlin',
    colorScheme: 'light',
  },
  expect: {
    toHaveScreenshot: { animations: 'disabled' },
  },
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: baseURL,
    reuseExistingServer: true,
  },
});
