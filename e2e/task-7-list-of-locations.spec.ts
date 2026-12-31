import { expect, type Page, test, type TestInfo } from '@playwright/test';
import { LOCATIONS } from '../src/game/locations';

const names = ['Ana', 'Marko', 'Petra'];
const START_TIME = new Date('2026-01-01T12:00:00Z');

const timer = (page: Page) => page.getByRole('timer');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const listed = (page: Page) => page.getByRole('listitem');
const isPc = (testInfo: TestInfo) => testInfo.project.name === 'pc';

// A screen ignores taps in its first half second, and the clock stands still until it is moved.
async function tap(page: Page, name: string) {
  await page.clock.runFor(500);
  await button(page, name).click();
}

/** Goes from the setup screen, through every card, to the round screen. */
async function reachRound(page: Page, minutes = 8) {
  const field = page.getByRole('textbox', { name: 'Player name' });
  for (const name of names) {
    await field.fill(name);
    await field.press('Enter');
  }
  for (let change = 8; change > minutes; change -= 1) await button(page, 'One minute less').click();
  await button(page, 'Start the round').click();

  for (const [index, name] of names.entries()) {
    await tap(page, `I am ${name}, I have it`);
    await tap(page, "Can't hold? Show it for 5 seconds");
    await page.clock.runFor(5000);
    await page.clock.runFor(500);
    await page.getByRole('button', { name: /^Done/ }).click();
    if (index < names.length - 1) await expect(page.getByText('Pass the phone to')).toBeVisible();
  }
  await expect(timer(page)).toBeVisible();
}

// On the PC the list is always there, and there is nothing to open.
async function openList(page: Page, testInfo: TestInfo) {
  if (!isPc(testInfo)) await tap(page, 'All locations');
  await expect(heading(page, 'All locations')).toBeVisible();
}

async function attach(page: Page, testInfo: TestInfo, name: string) {
  const path = testInfo.outputPath(`${name}.png`);
  await page.screenshot({ path });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

async function overflow(page: Page) {
  return page.evaluate(() => ({
    x: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    y: document.documentElement.scrollHeight - document.documentElement.clientHeight,
  }));
}

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: START_TIME });
  await page.goto('/');
  await page.clock.pauseAt(new Date(START_TIME.getTime() + 60_000));
});

test('all 24 locations are on the screen without scrolling', async ({ page }, testInfo) => {
  await reachRound(page);
  await openList(page, testInfo);

  await expect(listed(page)).toHaveText([...LOCATIONS]);
  expect(LOCATIONS).toHaveLength(24);
  for (const item of await listed(page).all()) {
    await expect(item).toBeInViewport({ ratio: 1 });
  }
  expect(await overflow(page)).toEqual({ x: 0, y: 0 });
  await attach(page, testInfo, 'list of locations');
});

test('the clock stays visible and keeps running with the list open', async ({ page }, testInfo) => {
  await reachRound(page);
  await openList(page, testInfo);

  await expect(timer(page)).toHaveCount(1);
  await expect(timer(page)).toBeInViewport({ ratio: 1 });
  await page.clock.runFor(10_000);
  await expect(timer(page)).toHaveText(/^7:(49|50)$/);
});

test('the round ends at 0 with the list open', async ({ page }, testInfo) => {
  await reachRound(page, 1);
  await openList(page, testInfo);

  await page.clock.runFor(60_000);

  await expect(heading(page, 'Who is the spy?')).toBeVisible();
  await expect(listed(page)).toHaveCount(0);
});

test('nothing marks the dealt location', async ({ page }, testInfo) => {
  // The deal asks for the location first: the fourth of 24.
  await page.evaluate(() => {
    const values = [3.5 / 24, 0, 0];
    Math.random = () => values.shift() ?? 0;
  });
  await reachRound(page);
  await openList(page, testInfo);

  // Moving the dealt location would mark it too.
  await expect(listed(page)).toHaveText([...LOCATIONS]);
  const shapes = await listed(page).evaluateAll((items) =>
    items.map((item) => item.outerHTML.replace(item.textContent, '')),
  );
  expect(new Set(shapes).size).toBe(1);
  const source = await page.content();
  expect(source.split('Casino')).toHaveLength(2);
  expect(page.url()).not.toContain('Casino');
});

test('"Back to the timer" closes the list', async ({ page }, testInfo) => {
  await reachRound(page);

  test.skip(isPc(testInfo), 'the PC has no list to close');
  await expect(listed(page)).toHaveCount(0);
  await tap(page, 'All locations');
  await expect(button(page, 'End the round')).toBeHidden();
  await tap(page, 'Back to the timer');

  await expect(listed(page)).toHaveCount(0);
  await expect(button(page, 'End the round')).toBeVisible();
});

test('a double tap on "All locations" leaves the list open', async ({ page }, testInfo) => {
  test.skip(isPc(testInfo), 'the PC has no list to close');
  await reachRound(page);
  await tap(page, 'All locations');

  // Without force, the test would wait until the list takes taps.
  await button(page, 'Back to the timer').click({ force: true });

  await expect(listed(page)).toHaveCount(24);
});

test('a double tap on "Back to the timer" does not end the round', async ({ page }, testInfo) => {
  await reachRound(page);
  test.skip(isPc(testInfo), 'the PC has no list to close');
  await openList(page, testInfo);

  await tap(page, 'Back to the timer');
  // Without force, the test would wait until the screen takes taps.
  await button(page, 'End the round').click({ force: true });

  await expect(timer(page)).toBeVisible();
  await expect(heading(page, 'Who is the spy?')).toHaveCount(0);
});

test('the list can be opened and closed with a keyboard', async ({ page }, testInfo) => {
  test.skip(isPc(testInfo), 'the PC has no list to close');
  await reachRound(page);

  await page.clock.runFor(500);
  await button(page, 'All locations').focus();
  await page.keyboard.press('Enter');
  await expect(button(page, 'Back to the timer')).toBeFocused();
  await page.clock.runFor(500);
  await page.keyboard.press('Enter');

  await expect(button(page, 'All locations')).toBeFocused();
});

test('on the PC the list is next to the clock', async ({ page }, testInfo) => {
  test.skip(!isPc(testInfo), 'a phone has no room for both');
  await reachRound(page);

  const clock = await timer(page).boundingBox();
  const list = await page.getByRole('list').boundingBox();
  if (!clock || !list) throw new Error('the clock or the list is not shown');
  expect(list.x).toBeGreaterThan(clock.x + clock.width);
  const pause = await button(page, 'Pause').boundingBox();
  const end = await button(page, 'End the round').boundingBox();
  expect(pause?.width).toBe(end?.width);
  await expect(heading(page, 'All locations')).toHaveCSS('font-size', '32px');
  await expect(button(page, 'All locations')).toBeHidden();
  await expect(button(page, 'Back to the timer')).toBeHidden();
  await attach(page, testInfo, 'round screen with the list');
});

test('a list opened on a narrow window stays next to the clock on a wide one', async ({
  page,
}, testInfo) => {
  test.skip(isPc(testInfo), 'starts on a narrow window');
  await reachRound(page);
  await tap(page, 'All locations');

  await page.setViewportSize({ width: 1280, height: 800 });

  await expect(timer(page)).toHaveCount(1);
  await expect(page.getByRole('heading', { name: /asks first$/ })).toBeVisible();
  await expect(listed(page)).toHaveCount(24);
  await expect(button(page, 'Back to the timer')).toBeHidden();
});
