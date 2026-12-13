import { expect, test, type Page } from '@playwright/test';

// The page opens on about:blank first, so leaving the app's own history entries lands there.
test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(openTab(page)).toHaveText('Day');
});

test('back retraces the visited tabs, then leaves the app', async ({ page }) => {
  for (const tab of ['Foods', 'Recipes', 'Foods', 'Settings']) await selectTab(page, tab);

  for (const tab of ['Foods', 'Recipes', 'Foods', 'Day']) {
    await page.goBack();
    await expect(openTab(page)).toHaveText(tab);
  }

  await page.goBack();
  await expect(page).toHaveURL('about:blank');
});

test('back closes a page before it steps back in the tab trail', async ({ page }) => {
  await selectTab(page, 'Foods');
  await page.getByRole('button', { name: 'New Food' }).click();
  await expect(page.getByRole('heading', { name: 'New Food' })).toBeVisible();

  await page.goBack();
  await expect(openTab(page)).toHaveText('Foods');

  await page.goBack();
  await expect(openTab(page)).toHaveText('Day');
});

test('a reload opens Day and leaves no guard to swallow a back press', async ({ page }) => {
  await selectTab(page, 'Foods');
  await page.reload();
  await expect(openTab(page)).toHaveText('Day');

  await page.goBack();
  await expect(page).toHaveURL('about:blank');
});

test('leaving a page with unsaved changes asks first', async ({ page }) => {
  await selectTab(page, 'Foods');
  await page.getByRole('button', { name: 'New Food' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Quince');

  const dialog = page.waitForEvent('dialog');
  await page.close({ runBeforeUnload: true });
  expect((await dialog).type()).toBe('beforeunload');
});

function tabBar(page: Page) {
  return page.getByRole('navigation', { name: 'Main navigation' });
}

function openTab(page: Page) {
  return tabBar(page).locator('[aria-current="page"]');
}

async function selectTab(page: Page, name: string) {
  await tabBar(page).getByRole('button', { name }).click();
  await expect(openTab(page)).toHaveText(name);
}
