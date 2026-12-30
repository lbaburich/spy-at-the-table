import { expect, type Page, test } from '@playwright/test';

const names = ['Ana', 'Marko', 'Petra', 'Ivan', 'Sara', 'Luka', 'Maja', 'Dino'];

async function add(page: Page, name: string) {
  const field = page.getByRole('textbox', { name: 'Player name' });
  await field.fill(name);
  await field.press('Enter');
}

const start = (page: Page) => page.getByRole('button', { name: 'Start the round' });
const rows = (page: Page) => page.getByRole('listitem');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('the round can start with 3 to 8 players', async ({ page }) => {
  const hint = page.getByText('Add at least 3 players.');

  for (const name of names.slice(0, 2)) await add(page, name);
  await expect(start(page)).toBeDisabled();
  await expect(hint).toBeVisible();

  await add(page, 'Petra');
  await expect(start(page)).toBeEnabled();
  await expect(hint).toBeHidden();

  for (const name of names.slice(3)) await add(page, name);
  await expect(rows(page)).toHaveCount(8);
  await expect(start(page)).toBeEnabled();
});

test('Enter adds the name, empties the field and keeps the focus there', async ({ page }) => {
  const field = page.getByRole('textbox', { name: 'Player name' });

  await add(page, '  Ana  ');

  await expect(rows(page)).toHaveText([/Ana/]);
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();
});

test('the Add button adds the name', async ({ page }) => {
  await page.getByRole('textbox', { name: 'Player name' }).fill('Ana');
  await page.getByRole('button', { name: 'Add', exact: true }).click();

  await expect(rows(page)).toHaveText([/Ana/]);
});

test('empty names, repeated names and a ninth player are refused', async ({ page }) => {
  const message = page.getByRole('status').filter({ hasText: /\./ });

  await add(page, '   ');
  await expect(message).toHaveText('Type a name first.');
  await expect(rows(page)).toHaveCount(0);

  await add(page, 'Ana');
  await expect(message).toHaveCount(0);

  await add(page, 'aNA');
  await expect(message).toHaveText('That name is already in the list.');
  await expect(rows(page)).toHaveCount(1);

  for (const name of names.slice(1)) await add(page, name);
  await add(page, 'Nina');
  await expect(message).toHaveText('8 players is the most.');
  await expect(rows(page)).toHaveCount(8);
});

test('each player can be removed by name', async ({ page }) => {
  for (const name of names.slice(0, 3)) await add(page, name);

  await page.getByRole('button', { name: 'Remove Marko' }).click();

  await expect(rows(page)).toHaveText([/Ana/, /Petra/]);
  await expect(start(page)).toBeDisabled();
});

test('the round length moves by 1 and stays between 1 and 30', async ({ page }) => {
  const less = page.getByRole('button', { name: 'One minute less' });
  const more = page.getByRole('button', { name: 'One minute more' });
  const length = (minutes: number) => page.getByText(`${String(minutes)} min`, { exact: true });

  await expect(length(8)).toBeVisible();
  await more.click();
  await expect(length(9)).toBeVisible();
  await less.click();
  await less.click();
  await expect(length(7)).toBeVisible();

  for (let i = 0; i < 6; i++) await less.click();
  await expect(length(1)).toBeVisible();
  await expect(less).toBeDisabled();
  // The button stays focusable, so a keyboard player does not lose their place at the limit.
  await less.press('Enter');
  await expect(less).toBeFocused();
  await expect(length(1)).toBeVisible();

  for (let i = 0; i < 29; i++) await more.click();
  await expect(length(30)).toBeVisible();
  await expect(more).toBeDisabled();
  await more.press('Enter');
  await expect(length(30)).toBeVisible();
});

test('names of 20 characters fit on the screen', async ({ page }, testInfo) => {
  const field = page.getByRole('textbox', { name: 'Player name' });
  await expect(field).toHaveAttribute('maxlength', '20');

  await add(page, 'W'.repeat(20));
  await add(page, 'Maximilian Alexander');

  await expect(rows(page)).toHaveCount(2);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  for (const row of await rows(page).all()) {
    expect(await row.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  }

  const path = testInfo.outputPath('long-names.png');
  await page.screenshot({ path, fullPage: true });
  await testInfo.attach('names of 20 characters', { path, contentType: 'image/png' });
});

test('the setup screen follows the design', async ({ page }, testInfo) => {
  for (const name of names.slice(0, 5)) await add(page, name);

  const pc = testInfo.project.name === 'pc';
  await expect(
    page.getByText(
      pc
        ? '3 to 8 players, in the order they come to the screen.'
        : '3 to 8 players, in the order the phone goes round.',
    ),
  ).toBeVisible();

  const heading = await page.getByRole('heading', { name: 'Who is playing?' }).boundingBox();
  const list = await page.getByRole('list').boundingBox();
  const button = await start(page).boundingBox();
  if (!heading || !list || !button) throw new Error('a part of the screen is not shown');
  if (pc) {
    expect(button.x).toBe(heading.x);
    expect(list.x).toBeGreaterThan(button.x + button.width);
  } else {
    expect(list.x).toBe(button.x);
    // The phone screen is 844 high and ends with 32 px of padding.
    expect(button.y + button.height).toBe(812);
  }
  await expect(start(page)).toHaveCSS('background-color', 'rgb(255, 198, 26)');

  const path = testInfo.outputPath('setup.png');
  await page.screenshot({ path });
  await testInfo.attach('setup screen', { path, contentType: 'image/png' });
});

test('removing a player with the keyboard moves the focus to the name field', async ({ page }) => {
  await add(page, 'Ana');

  await page.getByRole('button', { name: 'Remove Ana' }).press('Enter');

  await expect(page.getByRole('textbox', { name: 'Player name' })).toBeFocused();
});

test('changing the players keeps the round length, and the other way round', async ({ page }) => {
  await add(page, 'Ana');
  await page.getByRole('button', { name: 'One minute more' }).click();
  await add(page, 'Marko');
  await page.getByRole('button', { name: 'Remove Ana' }).click();

  await expect(rows(page)).toHaveText([/Marko/]);
  await expect(page.getByText('9 min', { exact: true })).toBeVisible();
});

test('the longest round length stays on one line', async ({ page }) => {
  const minutes = page.getByText(/^\d+ min$/);
  const oneLine = (await minutes.boundingBox())?.height;

  const more = page.getByRole('button', { name: 'One minute more' });
  for (let i = 8; i < 30; i++) await more.click();

  await expect(minutes).toHaveText('30 min');
  expect((await minutes.boundingBox())?.height).toBe(oneLine);
});

// Two taps in the same spot, as fast as a finger double taps.
async function doubleTap(page: Page, x: number, y: number, touch: boolean) {
  for (let i = 0; i < 2; i++) {
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  }
}

test('a double tap on Add keeps the new player', async ({ page, hasTouch }) => {
  await page.getByRole('textbox', { name: 'Player name' }).fill('Ana');
  const box = await page.getByRole('button', { name: 'Add', exact: true }).boundingBox();
  if (!box) throw new Error('the Add button is not shown');

  // Near the top right corner, where the new row's Remove button appears.
  await doubleTap(page, box.x + box.width - 20, box.y + 4, hasTouch);

  await expect(rows(page)).toHaveText([/Ana/]);
});

test('a double tap on Remove removes one player', async ({ page, hasTouch }) => {
  for (const name of names.slice(0, 4)) await add(page, name);
  const box = await page.getByRole('button', { name: 'Remove Marko' }).boundingBox();
  if (!box) throw new Error('the Remove button is not shown');

  await doubleTap(page, box.x + box.width / 2, box.y + box.height / 2, hasTouch);

  await expect(rows(page)).toHaveText([/Ana/, /Petra/, /Ivan/]);
});

test('a later tap in the same spot removes the next player', async ({ page }) => {
  await page.clock.install();
  await page.reload();
  for (const name of names.slice(0, 4)) await add(page, name);
  const box = await page.getByRole('button', { name: 'Remove Ana' }).boundingBox();
  if (!box) throw new Error('the Remove button is not shown');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.click(x, y);
  await expect(rows(page)).toHaveCount(3);
  await page.clock.fastForward(1000);
  // On the PC the list stays centred, so it moves half a row when a row goes.
  const next = await page.getByRole('button', { name: 'Remove Marko' }).boundingBox();
  if (!next) throw new Error('the Remove button is not shown');
  await page.mouse.click(x, next.y + next.height / 2);

  await expect(rows(page)).toHaveText([/Petra/, /Ivan/]);
});

test('a double tap on the last Remove does not press Add', async ({ page, hasTouch }) => {
  for (const name of names.slice(0, 3)) await add(page, name);
  await page.getByRole('textbox', { name: 'Player name' }).fill('Ivan');
  const box = await page.getByRole('button', { name: 'Remove Petra' }).boundingBox();
  if (!box) throw new Error('the Remove button is not shown');

  // Near the bottom edge, where Add moves to when the last row goes.
  await doubleTap(page, box.x + 4, box.y + box.height - 3, hasTouch);

  await expect(rows(page)).toHaveText([/Ana/, /Marko/]);
});
