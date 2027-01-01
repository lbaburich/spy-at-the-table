import { chromium, expect, type Page, test, type TestInfo } from '@playwright/test';

const names = ['Ana', 'Marko', 'Petra'];
const START_TIME = new Date('2026-01-01T12:00:00Z');
const KEY = 'spy-at-the-table:v1';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const holdButton = (page: Page) => page.getByRole('button', { name: /^(Hold to|Let go to hide$)/ });
const doneButton = (page: Page) => page.getByRole('button', { name: /^Done/ });
const timer = (page: Page) => page.getByRole('timer');

// A screen ignores taps in its first half second, and the clock stands still until it is moved.
async function tap(page: Page, name: string) {
  await page.clock.runFor(500);
  await button(page, name).click();
}

async function addPlayers(page: Page) {
  const field = page.getByRole('textbox', { name: 'Player name' });
  for (const name of names) {
    await field.fill(name);
    await field.press('Enter');
  }
}

async function look(page: Page) {
  await tap(page, "Can't hold? Show it for 5 seconds");
  await page.clock.runFor(5500);
}

async function passOn(page: Page) {
  await look(page);
  await doneButton(page).click();
}

// Math.random always gives 0, so Ana is the spy and asks first, at the first location.
async function reachRound(page: Page) {
  await button(page, 'Start the round').click();
  for (const name of names) {
    await tap(page, `I am ${name}, I have it`);
    await passOn(page);
  }
  await expect(timer(page)).toBeVisible();
}

/** No card and no way to tell what was on one. */
async function expectNoCard(page: Page) {
  await expect(page.getByText('You are')).toHaveCount(0);
  await expect(page.getByRole('main')).not.toContainText('Airplane');
}

async function attach(page: Page, testInfo: TestInfo, name: string) {
  const path = testInfo.outputPath(`${name}.png`);
  await page.screenshot({ path });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

async function start(page: Page) {
  await page.clock.install({ time: START_TIME });
  await page.goto('/');
  await page.clock.pauseAt(new Date(START_TIME.getTime() + 60_000));
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
});

test('a refresh on setup keeps the names and the round length', async ({ page }) => {
  await start(page);
  await addPlayers(page);
  await button(page, 'One minute less').click();

  await page.reload();

  await expect(page.getByRole('listitem')).toContainText(names);
  await expect(page.getByText('7 min')).toBeVisible();
});

test('a refresh on a handover keeps the player and the seconds left', async ({
  page,
}, testInfo) => {
  await start(page);
  await addPlayers(page);
  await button(page, 'Start the round').click();
  await page.clock.runFor(6000);

  await page.reload();

  await expect(heading(page, 'Ana')).toBeVisible();
  await expect(page.getByText('Player 1 of 3')).toBeVisible();
  await expect(page.getByText('9 seconds to hand it over')).toBeVisible();
  await attach(page, testInfo, 'handover after a refresh');
});

test('a refresh while a card is held opens that hidden card', async ({
  page,
  hasTouch,
}, testInfo) => {
  await start(page);
  await addPlayers(page);
  await button(page, 'Start the round').click();
  await tap(page, 'I am Ana, I have it');
  await passOn(page);
  await tap(page, 'I am Marko, I have it');
  await page.clock.runFor(500);

  const box = await holdButton(page).boundingBox();
  if (!box) throw new Error('the button is not shown');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (hasTouch) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
  }
  await expect(page.getByText('You are at the')).toBeVisible();

  await page.reload();

  await expect(page.getByText('Player 2 of 3')).toBeVisible();
  await expect(holdButton(page)).toBeVisible();
  await expectNoCard(page);
  expect(await page.title()).not.toContain('Airplane');
  expect(page.url()).not.toContain('Airplane');
  await attach(page, testInfo, 'hidden card after a refresh');
});

test('a refresh on a card that was seen still offers "Done"', async ({ page }) => {
  await start(page);
  await addPlayers(page);
  await button(page, 'Start the round').click();
  await tap(page, 'I am Ana, I have it');
  await look(page);

  await page.reload();

  await expect(page.getByText('Player 1 of 3')).toBeVisible();
  await expect(doneButton(page)).toBeVisible();
  await expectNoCard(page);
});

test('a refresh in the round keeps who asks first and the time left', async ({
  page,
}, testInfo) => {
  await start(page);
  await addPlayers(page);
  await reachRound(page);
  await page.clock.runFor(60_000);
  await expect(timer(page)).toHaveText('7:00');

  await page.reload();

  await expect(timer(page)).toHaveText('7:00');
  await expect(heading(page, 'Ana asks first')).toBeVisible();
  await attach(page, testInfo, 'round after a refresh');

  await tap(page, 'Pause');
  await page.reload();
  await page.clock.runFor(60_000);

  await expect(button(page, 'Continue')).toBeVisible();
  await expect(timer(page)).toHaveText('7:00');
});

test('a refresh on the accuse and answer screens keeps the spy and the location', async ({
  page,
}, testInfo) => {
  await start(page);
  await addPlayers(page);
  await reachRound(page);
  await tap(page, 'End the round');

  await page.reload();

  await expect(heading(page, 'Who is the spy?')).toBeVisible();
  await expectNoCard(page);
  await attach(page, testInfo, 'accuse screen after a refresh');

  await tap(page, 'Show the answer');
  await page.reload();

  await expect(heading(page, 'Ana')).toBeVisible();
  await expect(page.getByText('Airplane', { exact: true })).toBeVisible();
  await attach(page, testInfo, 'answer screen after a refresh');
});

test('a clock that ran out while the tab was closed opens the accuse screen', async ({
  page,
  context,
}) => {
  await start(page);
  await addPlayers(page);
  await reachRound(page);
  await page.close();

  const later = await context.newPage();
  await later.clock.setSystemTime(new Date(START_TIME.getTime() + 60 * 60_000));
  await later.goto('/');

  await expect(heading(later, 'Who is the spy?')).toBeVisible();
});

for (const [what, data] of [
  ['broken', '{"screen":'],
  ['old', JSON.stringify({ screen: 'round', players: names })],
] as const) {
  test(`${what} saved data opens setup without an error`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('/');
    await page.evaluate(
      ([key, value]) => {
        localStorage.setItem(key, value);
      },
      [KEY, data] as const,
    );

    await page.reload();

    await expect(heading(page, 'Who is playing?')).toBeVisible();
    await expect(page.getByRole('listitem')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('the names are still there after the browser is closed and opened', async ({
  baseURL,
  viewport,
}, testInfo) => {
  const profile = testInfo.outputPath('profile');
  const open = () => chromium.launchPersistentContext(profile, { baseURL, viewport });
  const before = await open();
  const first = await before.newPage();
  await first.goto('/');
  await addPlayers(first);
  await before.close();

  const after = await open();
  const second = await after.newPage();
  await second.goto('/');

  await expect(second.getByRole('listitem')).toContainText(names);
  await after.close();
});

for (const what of ['blocked', 'full'] as const) {
  test(`the game works with storage ${what}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript((kind) => {
      const fail = () => {
        throw new DOMException(kind, kind === 'full' ? 'QuotaExceededError' : 'SecurityError');
      };
      if (kind === 'full') Storage.prototype.setItem = fail;
      else Object.defineProperty(window, 'localStorage', { get: fail });
    }, what);
    await start(page);
    await addPlayers(page);

    await reachRound(page);
    await tap(page, 'End the round');
    await tap(page, 'Show the answer');

    await expect(heading(page, 'Ana')).toBeVisible();
    expect(errors).toEqual([]);
  });
}
