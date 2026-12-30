import { expect, test } from '@playwright/test';

test('the start page shows one heading in white on black', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading')).toHaveCount(1);
  const heading = page.getByRole('heading', { level: 1, name: 'Who is playing?' });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(21, 23, 28)');
});

test('the heading font is loaded from the app itself', async ({ page, baseURL }, testInfo) => {
  const otherSites: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(`${String(baseURL)}/`)) otherSites.push(request.url());
  });
  await page.goto('/');

  const heading = page.getByRole('heading', { name: 'Who is playing?' });
  await expect(heading).toHaveCSS('font-family', /^"Barlow Semi Condensed"/);
  await expect(heading).toHaveCSS('font-weight', '700');
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.fonts].some(
          (font) =>
            font.family.replaceAll('"', '') === 'Barlow Semi Condensed' &&
            font.weight === '700' &&
            font.status === 'loaded',
        ),
      ),
    )
    .toBe(true);
  expect(otherSites).toEqual([]);

  const path = testInfo.outputPath('start-page.png');
  await page.screenshot({ path });
  await testInfo.attach('start page', { path, contentType: 'image/png' });
});
