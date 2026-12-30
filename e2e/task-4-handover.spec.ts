import { expect, type Locator, type Page, test, type TestInfo } from '@playwright/test';
import { LOCATIONS } from '../src/game/locations';

const names = ['Ana', 'Marko', 'Petra'];
const START_TIME = new Date('2026-01-01T12:00:00Z');

const doneButton = (page: Page) => page.getByRole('button', { name: /^Done/ });
const haveIt = (page: Page, name: string) =>
  page.getByRole('button', { name: `I am ${name}, I have it` });
const handoverOf = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const cardOf = (page: Page, name: string) =>
  page.getByRole('heading', { name: `${name}, only you should be looking` });

async function startRound(page: Page, players = names) {
  const field = page.getByRole('textbox', { name: 'Player name' });
  for (const name of players) {
    await field.fill(name);
    await field.press('Enter');
  }
  await page.getByRole('button', { name: 'Start the round' }).click();
}

// "Done" appears once the player has looked at their card.
async function look(page: Page) {
  await tap(page, page.getByRole('button', { name: "Can't hold? Show it for 5 seconds" }));
  await page.clock.runFor(5000);
}

// A screen ignores taps in its first half second, and the clock stands still until it is moved.
async function tap(page: Page, button: Locator) {
  await page.clock.runFor(500);
  await button.click();
}

async function tapAt(page: Page, x: number, y: number, touch: boolean) {
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function centre(button: Locator) {
  const box = await button.boundingBox();
  if (!box) throw new Error('the button is not shown');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function attach(page: Page, testInfo: TestInfo, name: string) {
  const path = testInfo.outputPath(`${name}.png`);
  await page.screenshot({ path });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
}

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: START_TIME });
  await page.goto('/');
  await page.clock.pauseAt(new Date(START_TIME.getTime() + 60_000));
});

test('the handover names the next player and their position', async ({ page }) => {
  await startRound(page);

  await expect(page.getByText('Player 1 of 3')).toBeVisible();
  await expect(page.getByText('Pass the phone to')).toBeVisible();
  await expect(handoverOf(page, 'Ana')).toBeVisible();
  await expect(page.getByText('15', { exact: true })).toBeVisible();
});

test('it counts down from 15 and then opens the hidden card', async ({ page }) => {
  await startRound(page);

  await page.clock.runFor(1000);
  await expect(page.getByText('14', { exact: true })).toBeVisible();
  await page.clock.runFor(13_000);
  await expect(page.getByText('1', { exact: true })).toBeVisible();
  await expect(handoverOf(page, 'Ana')).toBeVisible();

  await page.clock.runFor(1000);
  await expect(cardOf(page, 'Ana')).toBeVisible();
  await expect(page.getByText('Player 1 of 3')).toBeVisible();
  await expect(page.getByText(/spy|location/i)).toHaveCount(0);
  for (const location of LOCATIONS) {
    await expect(page.getByRole('main')).not.toContainText(location);
  }
});

test('the button opens the card straight away', async ({ page }) => {
  await startRound(page);

  await tap(page, haveIt(page, 'Ana'));

  await expect(cardOf(page, 'Ana')).toBeVisible();
});

test('players come up in the order entered, by waiting', async ({ page }) => {
  await startRound(page);

  for (const [index, name] of names.entries()) {
    await expect(page.getByText(`Player ${String(index + 1)} of 3`)).toBeVisible();
    await expect(handoverOf(page, name)).toBeVisible();
    await page.clock.runFor(15_000);
    await expect(cardOf(page, name)).toBeVisible();
    if (index < names.length - 1) {
      await look(page);
      await tap(page, doneButton(page));
    }
  }
});

test('players come up in the order entered, by tapping', async ({ page }) => {
  await startRound(page);

  for (const name of names) {
    await tap(page, haveIt(page, name));
    await expect(cardOf(page, name)).toBeVisible();
    await look(page);
    await tap(page, doneButton(page));
  }

  // The round comes next, and is not built yet: the last player stays on their card.
  await expect(page.getByText('Player 3 of 3')).toBeVisible();
  await expect(doneButton(page)).toBeVisible();
});

test('a tap as the time runs out does not skip a player', async ({ page, hasTouch }) => {
  await startRound(page);
  const { x, y } = await centre(haveIt(page, 'Ana'));

  await page.clock.runFor(15_000);
  await expect(cardOf(page, 'Ana')).toBeVisible();
  // The tap was meant for "I am Ana, I have it", and lands on the card screen.
  const option = await centre(page.getByRole('button', { name: "Can't hold?" }));
  await tapAt(page, x, y, hasTouch);
  await tapAt(page, option.x, option.y, hasTouch);

  await expect(cardOf(page, 'Ana')).toBeVisible();
});

test('a double tap does not skip a screen', async ({ page, hasTouch }) => {
  await startRound(page);
  await tap(page, haveIt(page, 'Ana'));
  await look(page);
  await page.clock.runFor(500);
  const pass = await centre(doneButton(page));

  await tapAt(page, pass.x, pass.y, hasTouch);
  await expect(handoverOf(page, 'Marko')).toBeVisible();
  const have = await centre(haveIt(page, 'Marko'));
  await tapAt(page, have.x, have.y, hasTouch);

  await expect(handoverOf(page, 'Marko')).toBeVisible();
});

test('after a phone was locked, the hidden card is waiting', async ({ page }) => {
  await startRound(page);

  await page.clock.fastForward('02:00');

  await expect(cardOf(page, 'Ana')).toBeVisible();
  await expect(page.getByText('Player 1 of 3')).toBeVisible();
});

test('the handover and the card follow the design', async ({ page }, testInfo) => {
  const pc = testInfo.project.name === 'pc';
  await startRound(page);

  const have = await haveIt(page, 'Ana').boundingBox();
  if (!have) throw new Error('the button is not shown');
  if (pc) {
    expect(have.width).toBeLessThanOrEqual(560);
    expect(have.x + have.width / 2).toBe(640);
  } else {
    expect(have.y + have.height).toBe(812);
  }
  await expectNoOverflow(page);
  await attach(page, testInfo, 'handover screen');

  await tap(page, haveIt(page, 'Ana'));
  await expect(page.getByRole('main')).toHaveCSS('background-color', 'rgb(255, 198, 26)');
  const heading = await cardOf(page, 'Ana').boundingBox();
  if (!heading) throw new Error('the heading is not shown');
  await expectNoOverflow(page);
  await attach(page, testInfo, 'hidden card');
});

for (const long of ['W'.repeat(20), 'Anamarija Horvatinec']) {
  test(`${long} fits on both screens without scrolling`, async ({ page, viewport }) => {
    if (!viewport) throw new Error('the page has no viewport');
    await startRound(page, [long, 'Marko', 'Petra']);

    await expect(handoverOf(page, long)).toBeVisible();
    await expectNoOverflow(page);
    const button = await haveIt(page, long).boundingBox();
    if (!button) throw new Error('the button is not shown');
    expect(button.y + button.height).toBeLessThanOrEqual(viewport.height);

    await tap(page, haveIt(page, long));
    await expect(cardOf(page, long)).toBeVisible();
    await expectNoOverflow(page);
  });
}
