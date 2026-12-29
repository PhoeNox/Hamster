import { expect, test, type Page } from '@playwright/test';

const sampleDay = new Date('2026-11-18T20:15:00+01:00');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(sampleDay);
  await page.goto('./');
  await importSampleBackup(page);
});

test('day view', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Dinner' })).toBeVisible();
  await expect(page.getByText('Red lentil dal')).toBeVisible();
  await expect(page).toHaveScreenshot('day-view.png');

  await page.getByRole('button', { name: 'Red lentil dal' }).click();
  await expect(page.getByRole('heading', { name: 'Edit Meal' })).toBeVisible();
  await expect(page.getByText('Coconut milk')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Nutrients' })).toBeVisible();
  await expect(page).toHaveScreenshot('meal-editor.png');
});

test('adding a Food to a Meal', async ({ page }) => {
  await page.getByRole('button', { name: 'Red lentil dal' }).click();
  const mealName = page.getByRole('textbox', { name: 'Name' });
  await mealName.fill('Dal with banana');

  // Back closes only the picker, which lies on top of the editor.
  await page.getByRole('button', { name: 'Add Food' }).click();
  await expect(page.getByRole('heading', { name: 'Add Food' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Edit Meal' })).toBeVisible();
  await expect(mealName).toHaveValue('Dal with banana');

  // Enter in the picker's search does not submit the editor's form underneath.
  await page.getByRole('button', { name: 'Add Food' }).click();
  const search = page.getByRole('searchbox', { name: 'Search Foods' });
  await search.fill('banana');
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Add Food' })).toBeVisible();

  await page.getByRole('button', { name: /Banana/ }).click();
  await expect(page.getByRole('heading', { name: 'Edit Meal' })).toBeVisible();
  await expect(mealName).toHaveValue('Dal with banana');
  await page.getByRole('button', { name: 'Add', exact: true }).click();

  await expect(page.getByRole('button', { name: 'Remove Portion' })).toHaveCount(5);
  await expect(page.getByRole('option', { name: '× 1 banana (120 g)' })).toBeAttached();
  await expect(page.getByRole('button', { name: 'Add Food' })).toBeVisible();
});

test('eating another Serving of a Meal', async ({ page }) => {
  await page.getByRole('button', { name: 'Red lentil dal' }).click();
  await page.getByRole('spinbutton', { name: 'Servings eaten' }).fill('2');

  const lentils = page.getByRole('spinbutton', { name: 'Amount' }).first();
  await expect(lentils).toHaveValue('125');
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  const dal = page.getByRole('button', { name: 'Red lentil dal' });
  await expect(dal).toContainText('Meal, 4 Foods · 2 Servings');
});

test('logging a Meal with entered Nutrients', async ({ page }) => {
  await page.getByRole('button', { name: 'Next day' }).click();
  await page.getByRole('button', { name: 'Log to Lunch' }).click();
  await page.getByRole('button', { name: 'New Meal' }).click();
  await expect(page.getByRole('radio', { name: 'Nutrients' })).toBeChecked();
  await page.getByRole('textbox', { name: 'Name' }).fill('Canteen lunch');
  await page.getByRole('spinbutton', { name: 'Energy' }).fill('650');
  await expect(page.getByRole('button', { name: 'Save as Recipe' })).toBeHidden();
  await expect(page).toHaveScreenshot('meal-editor-nutrients.png');

  // A Food with an invalid amount stays in the hidden list without blocking the save.
  await page.getByRole('radio', { name: 'Foods' }).check();
  await page.getByRole('button', { name: 'Add Food' }).click();
  await page.getByRole('button', { name: /Banana/ }).click();
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('spinbutton', { name: 'Amount' }).fill('-1');
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  await page.getByRole('radio', { name: 'Nutrients' }).check();
  await expect(page.getByRole('spinbutton', { name: 'Energy' })).toHaveValue('650');
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  const row = page.getByRole('region', { name: 'Lunch' }).getByRole('button', { name: /Canteen lunch/ });
  await expect(row).toHaveText(/Canteen lunch\s+Meal\s+·\s+1 Serving\s+650\s+kcal/);

  // Saving the empty Foods asks before the entered Nutrients are lost.
  await row.click();
  await page.getByRole('radio', { name: 'Foods' }).check();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const question = page.getByRole('dialog', { name: 'Save without the Nutrients?' });
  await question.getByRole('button', { name: 'Keep editing' }).click();
  await expect(question).toBeHidden();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await question.getByRole('button', { name: 'Save anyway' }).click();
  await expect(row).toHaveText(/Canteen lunch\s+Meal, 0 Foods/);

  await row.click();
  await page.getByRole('radio', { name: 'Nutrients' }).check();
  await page.getByRole('spinbutton', { name: 'Energy' }).fill('650');
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  // Switching the saved Meal is an unsaved change, and so is a Food left in the hidden list.
  await row.click();
  await expect(page.getByRole('radio', { name: 'Nutrients' })).toBeChecked();
  await page.getByRole('radio', { name: 'Foods' }).check();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await page.getByRole('button', { name: 'Add Food' }).click();
  await page.getByRole('button', { name: /Banana/ }).click();
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('radio', { name: 'Nutrients' }).check();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog', { name: 'Discard changes?' })).toBeVisible();
});

test('switching a Meal of Foods to Nutrients', async ({ page }) => {
  await page.getByRole('button', { name: 'Red lentil dal' }).click();
  await page.getByRole('radio', { name: 'Nutrients' }).check();
  await expect(page.getByRole('spinbutton', { name: 'Energy' })).toHaveValue('348.63');

  // An unchanged prefill is no unsaved change once the Foods are shown again.
  await page.getByRole('radio', { name: 'Foods' }).check();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Edit Meal' })).toBeHidden();
});

test('food entry editor', async ({ page }) => {
  await page.getByRole('button', { name: 'Wholegrain bread' }).click();
  await expect(page.getByRole('heading', { name: 'Wholegrain bread' })).toBeVisible();
  await expect(page.getByRole('option', { name: '× 1 slice (40 g)' })).toBeAttached();
  await expect(page.getByRole('region', { name: 'Nutrients' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete Entry' })).toBeVisible();
  await expect(tabBar(page)).toBeHidden();
  await expect(page).toHaveScreenshot('food-entry-editor.png');

  await page.getByRole('spinbutton', { name: 'Amount' }).fill('80');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog', { name: 'Discard changes?' })).toBeVisible();
});

test('empty day', async ({ page }) => {
  await page.getByRole('button', { name: 'Next day' }).click();
  await expect(page.getByRole('button', { name: 'Log to Snacks' })).toBeVisible();
  await expect(page).toHaveScreenshot('empty-day.png');
});

test('day view in dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.getByText('Red lentil dal')).toBeVisible();
  await expect(page).toHaveScreenshot('day-view-dark.png');
});

test('day view with more than five Tracked Nutrients', async ({ page }) => {
  await tabBar(page).getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('switch', { name: 'Calcium' }).check();
  await page.getByRole('switch', { name: 'Iron' }).check();
  await tabBar(page).getByRole('button', { name: 'Day' }).click();
  await expect(page.getByRole('button', { name: 'Show 3 more' })).toBeVisible();
  await expect(page).toHaveScreenshot('day-view-many-nutrients.png');
});

test('log page', async ({ page }) => {
  await page.getByRole('button', { name: 'Next day' }).click();
  await page.getByRole('button', { name: 'Log to Snacks' }).click();
  await expect(page.getByRole('heading', { name: 'Log to Snacks' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Recipes' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Foods' })).toBeVisible();
  await expect(tabBar(page)).toBeHidden();
  await expect(page).toHaveScreenshot('log-page.png');

  await page.getByRole('region', { name: 'Recipes' }).getByRole('button', { name: 'Porridge' }).click();
  await expect(page.getByRole('spinbutton', { name: 'Servings eaten' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();

  await page.getByRole('searchbox', { name: 'Search Recipes and Foods' }).fill('banana');
  await page.getByRole('region', { name: 'Foods' }).getByRole('button', { name: /Banana/ }).click();
  await expect(page.getByRole('heading', { name: 'Banana' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Log to Snacks' })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search Recipes and Foods' })).toHaveValue('banana');

  await page.getByRole('region', { name: 'Foods' }).getByRole('button', { name: /Banana/ }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('region', { name: 'Snacks' }).getByRole('button', { name: /Banana/ })).toBeVisible();
});

test('logging a Recipe needs a positive number of Servings', async ({ page }) => {
  await page.getByRole('button', { name: 'Next day' }).click();
  await page.getByRole('button', { name: 'Log to Snacks' }).click();
  await page.getByRole('region', { name: 'Recipes' }).getByRole('button', { name: 'Porridge' }).click();
  const servingsEaten = page.getByRole('spinbutton', { name: 'Servings eaten' });
  const save = page.getByRole('button', { name: 'Save' });

  await servingsEaten.fill('0');
  await expect(save).toBeDisabled();

  await servingsEaten.fill('0.5');
  await save.click();
  await expect(page.getByRole('region', { name: 'Snacks' }).getByRole('button', { name: /Porridge/ })).toBeVisible();
});

test('recipe editor', async ({ page }) => {
  await tabBar(page).getByRole('button', { name: 'Recipes' }).click();
  await page.getByRole('button', { name: 'Red lentil dal' }).click();
  await expect(page.getByRole('region', { name: 'Nutrients per Serving' })).toBeVisible();
  await expect(tabBar(page)).toBeHidden();
  await expect(page).toHaveScreenshot('recipe-editor.png');

  await page.getByRole('button', { name: 'Add Ingredient' }).click();
  await page.getByRole('searchbox', { name: 'Search Recipes and Foods' }).fill('por');
  await page.getByRole('region', { name: 'Recipes' }).getByRole('button', { name: 'Porridge' }).click();
  await expect(page.getByRole('heading', { name: 'Red lentil dal' })).toBeVisible();
  await expect(page.getByText('Porridge')).toBeVisible();
  await expect(page.getByText('Servings', { exact: true })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Unit' })).toHaveCount(4);
});

test('deleting a Food that a Recipe uses', async ({ page }) => {
  await tabBar(page).getByRole('button', { name: 'Foods' }).click();
  await page.getByRole('button', { name: /Rolled oats/ }).click();
  await page.getByRole('button', { name: 'Delete Food' }).click();
  await expect(page.getByRole('alert').getByText('Porridge')).toBeVisible();

  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: /Rolled oats/ })).toBeVisible();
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
