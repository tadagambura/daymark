import { expect, test, type Page } from '@playwright/test';

async function finishIntro(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('intro')).toBeVisible();
  await page.getByTestId('intro-start').click();
  await expect(page.getByTestId('countdowns')).toBeVisible();
}
const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
};
async function add(page: Page, name: string, date: string) {
  await page.getByTestId('countdown-add').click();
  await page.getByTestId('countdown-name').fill(name);
  await page.getByTestId('countdown-date').fill(date);
  await page.getByTestId('countdown-save').click();
}

test('one tap adds Christmas; a holiday gets a packing list; both persist', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await finishIntro(page);
  await page.getByTestId('quick-Christmas Day').click();
  await expect(page.getByTestId('countdown-Christmas Day')).toBeVisible();
  await page.getByTestId('quick-Holiday').click();
  await page.getByTestId('countdown-save').click();
  await expect(page.getByText('Type a date, like 25/12/2026 or 25 Dec.')).toBeVisible();
  await page.getByTestId('countdown-date').fill(inDays(10));
  await page.getByTestId('task-Outfits').click();
  await page.getByTestId('countdown-save').click();
  await expect(page.getByTestId('countdown-Holiday')).toContainText('10');
  await expect(page.getByTestId('countdown-Holiday')).toContainText('9 to do');
  await page.reload();
  await page.getByTestId('countdown-Holiday').click();
  await expect(page.getByTestId('task-Outfits')).toHaveAttribute('aria-checked', 'true');
  expect(errors).toEqual([]);
});

test('a past date counts the days since, and today is a celebration', async ({ page }) => {
  await finishIntro(page);
  await add(page, 'Stopped smoking', inDays(-30));
  await expect(page.getByTestId('countdown-Stopped smoking')).toContainText('days since');
  await add(page, 'Concert', inDays(0));
  await expect(page.getByTestId('celebrate')).toContainText('Concert is today!');
});

test('add a person, note an idea, mark it bought', async ({ page }) => {
  await finishIntro(page);
  await page.getByRole('tab', { name: /People/ }).click();
  await page.getByTestId('person-add').click();
  await page.getByTestId('person-name').fill('Ama');
  await page.getByTestId('person-save').click();
  await expect(page.getByText('Add a birthday or an anniversary.')).toBeVisible();
  await page.getByTestId('person-birthday').fill(inDays(9).split('/').slice(0, 2).join('/'));
  await page.getByTestId('person-save').click();
  await page.getByTestId('idea-input').fill('Pottery class');
  await page.getByTestId('idea-add').click();
  await expect(page.getByTestId('next-birthday')).toContainText('9 days to go');
  await page.goto('/');
  await expect(page.getByTestId('soon-Ama')).toContainText('Pottery class');
  await page.getByTestId('soon-Ama').click();
  await page.getByTestId('bought-birthday').click();
  await expect(page.getByTestId('celebrate')).toContainText('Ama is sorted');
  await page.goto('/');
  await expect(page.getByTestId('soon-Ama')).toContainText('Bought');
});

test('free stops at three countdowns; Premium carries on (test mode)', async ({ page }) => {
  await finishIntro(page);
  for (const n of [1, 2, 3]) {
    await add(page, `Thing ${n}`, inDays(n));
    await expect(page.getByTestId(`countdown-Thing ${n}`)).toBeVisible();
  }
  await page.getByTestId('countdown-add').click();
  await expect(page.getByTestId('paywall')).toBeVisible();
  await page.getByTestId('paywall-buy').click();
  await page.getByTestId('paywall-done').click();
  await add(page, 'Thing 4', inDays(4));
  await expect(page.getByTestId('countdown-Thing 4')).toBeVisible();
});
