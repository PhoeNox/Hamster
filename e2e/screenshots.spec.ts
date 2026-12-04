import { expect, test, type Page } from '@playwright/test';

const sampleDay = new Date('2026-11-18T20:15:00+01:00');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(sampleDay);
  await page.goto('./');
  await importSampleBackup(page);
});

test('day view', async ({ page }) => {
  const lunch = page.locator('summary', { hasText: 'Red lentil dal' });
  await lunch.click();
  await expect(page.getByText('Coconut milk')).toBeVisible();
  await expect(page).toHaveScreenshot('day-view.png', { fullPage: true });
});

test('day view in dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.getByText('Red lentil dal')).toBeVisible();
  await expect(page).toHaveScreenshot('day-view-dark.png', { fullPage: true });
});

test('day view with more than five Tracked Nutrients', async ({ page }) => {
  await tabBar(page).getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('switch', { name: 'Calcium' }).check();
  await page.getByRole('switch', { name: 'Iron' }).check();
  await tabBar(page).getByRole('button', { name: 'Day' }).click();
  await expect(page.getByRole('button', { name: 'Show 3 more' })).toBeVisible();
  await expect(page).toHaveScreenshot('day-view-many-nutrients.png', { fullPage: true });
});

test('log sheet', async ({ page }) => {
  await tabBar(page).getByRole('button', { name: 'Log' }).click();
  await expect(page.getByRole('dialog', { name: 'Log' })).toBeVisible();
  await expect(page).toHaveScreenshot('log-sheet.png');
});

test('recipe editor', async ({ page }) => {
  await tabBar(page).getByRole('button', { name: 'Recipes' }).click();
  await page.getByRole('button', { name: 'Red lentil dal' }).click();
  await expect(page.getByRole('group', { name: 'Nutrients per Serving' })).toBeVisible();
  await expect(tabBar(page)).toBeHidden();
  await expect(page).toHaveScreenshot('recipe-editor.png');
});

function tabBar(page: Page) {
  return page.getByRole('navigation', { name: 'Main navigation' });
}

async function importSampleBackup(page: Page) {
  await tabBar(page).getByRole('button', { name: 'Settings' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByLabel('Import data').setInputFiles('e2e/sample-backup.json');
  await expect(page.getByRole('switch', { name: 'Fibre' })).toBeChecked();
  await tabBar(page).getByRole('button', { name: 'Day' }).click();
}
