import { expect, type Page, test, type TestInfo } from '@playwright/test';
import { LOCATIONS } from '../src/game/locations';

const names = ['Ana', 'Marko', 'Petra'];
const START_TIME = new Date('2026-01-01T12:00:00Z');

const timer = (page: Page) => page.getByRole('timer');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const accusation = (page: Page) => page.getByRole('heading', { name: 'Who is the spy?' });

// A screen ignores taps in its first half second, and the clock stands still until it is moved.
async function tap(page: Page, name: string) {
  await page.clock.runFor(500);
  await button(page, name).click();
}

/** Goes from the setup screen, through every card, to the round screen. */
async function reachRound(page: Page, minutes = 8, players = names) {
  const field = page.getByRole('textbox', { name: 'Player name' });
  for (const name of players) {
    await field.fill(name);
    await field.press('Enter');
  }
  const step = minutes < 8 ? 'One minute less' : 'One minute more';
  for (let change = 0; change < Math.abs(minutes - 8); change += 1)
    await button(page, step).click();
  await button(page, 'Start the round').click();

  for (const [index, name] of players.entries()) {
    await tap(page, `I am ${name}, I have it`);
    await tap(page, "Can't hold? Show it for 5 seconds");
    await page.clock.runFor(5000);
    await page.clock.runFor(500);
    await page.getByRole('button', { name: /^Done/ }).click();
    if (index < players.length - 1) await expect(page.getByText('Pass the phone to')).toBeVisible();
  }
  await expect(timer(page)).toBeVisible();
}

// What a page does when a phone is locked: time passes, and no timer runs in the meantime.
async function lockFor(page: Page, ms: number) {
  const now = await page.evaluate(() => Date.now());
  await page.clock.setSystemTime(now + ms);
  await page.clock.runFor(250);
}

async function setVisibility(page: Page, state: 'hidden' | 'visible') {
  await page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
}

/** Stands in for the browser's wake lock, and counts what the app asks for and still holds. */
async function fakeWakeLock(page: Page) {
  await page.addInitScript(() => {
    const locks = { requests: 0, held: new Set<number>() };
    Object.assign(window, { locks });
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: () => {
          const id = (locks.requests += 1);
          locks.held.add(id);
          return Promise.resolve({
            release: () => {
              locks.held.delete(id);
              return Promise.resolve();
            },
          });
        },
      },
    });
  });
  await page.reload();
}

interface Locks {
  locks: { requests: number; held: Set<number> };
}

const held = (page: Page) => page.evaluate(() => (window as unknown as Locks).locks.held.size);

// The browser lets go of every lock when the page is hidden.
const dropLocks = (page: Page) =>
  page.evaluate(() => {
    (window as unknown as Locks).locks.held.clear();
  });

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

test('the clock starts at the chosen length and counts down', async ({ page }) => {
  await reachRound(page, 2);

  await expect(timer(page)).toHaveText('2:00');
  await page.clock.runFor(1000);
  await expect(timer(page)).toHaveText('1:59');
  await page.clock.runFor(59_000);
  await expect(timer(page)).toHaveText('1:00');
});

test('the time is rounded up to whole seconds', async ({ page }) => {
  await reachRound(page, 1);

  await page.clock.runFor(750);
  await expect(timer(page)).toHaveText('1:00');
});

test('after 30 seconds in the background the time is right', async ({ page }) => {
  await reachRound(page);

  await setVisibility(page, 'hidden');
  await lockFor(page, 30_000);
  await setVisibility(page, 'visible');

  await expect(timer(page)).toHaveText('7:30');
});

test('Pause stops the clock, and Continue goes on from the same time', async ({ page }) => {
  await reachRound(page);
  await page.clock.runFor(10_000);

  await tap(page, 'Pause');
  await expect(timer(page)).toHaveText('7:50');
  await lockFor(page, 60_000);
  await page.clock.runFor(5000);
  await expect(timer(page)).toHaveText('7:50');

  await button(page, 'Continue').click();
  await page.clock.runFor(250);
  await expect(timer(page)).toHaveText('7:50');
  await page.clock.runFor(5000);
  await expect(timer(page)).toHaveText('7:45');
  await expect(button(page, 'Pause')).toBeVisible();
});

test('the first asker from the deal is named', async ({ page }) => {
  // The deal asks for the location, then the spy, then who asks first: the second of three.
  await page.evaluate(() => {
    const values = [0, 0, 0.5];
    Math.random = () => values.shift() ?? 0;
  });

  await reachRound(page);

  await expect(page.getByRole('heading', { name: 'Marko asks first' })).toBeVisible();
});

test('the round screen shows no card', async ({ page }) => {
  await reachRound(page);

  await expect(page.getByText('You are')).toHaveCount(0);
  // Every location is in the list of all of them, and nowhere else.
  const text = await page.getByRole('main').evaluate((main) => {
    const copy = main.cloneNode(true) as Element;
    copy.querySelector('ul')?.remove();
    return copy.textContent;
  });
  for (const location of LOCATIONS) {
    expect(text).not.toContain(location);
  }
});

test('at 0 "Who is the spy?" opens', async ({ page }) => {
  await reachRound(page, 1);

  // The clock was started by the last tap, up to a moment ago.
  await page.clock.runFor(59_000);
  await expect(timer(page)).toHaveText('0:01');
  await page.clock.runFor(1000);

  await expect(accusation(page)).toHaveCount(1);
  await expect(timer(page)).toHaveCount(0);
  await page.clock.runFor(60_000);
  await expect(accusation(page)).toHaveCount(1);
});

test('a clock that ran out on a locked phone opens "Who is the spy?"', async ({ page }) => {
  await reachRound(page, 1);

  await lockFor(page, 120_000);

  await expect(accusation(page)).toBeVisible();
});

test('"End the round" opens "Who is the spy?"', async ({ page }) => {
  await reachRound(page);

  await tap(page, 'End the round');

  await expect(accusation(page)).toHaveCount(1);
  await page.clock.runFor(600_000);
  await expect(accusation(page)).toHaveCount(1);
});

test('a double tap on "Done, start the round" does not end the round', async ({ page }) => {
  await reachRound(page);

  // Without force, the test would wait until the screen takes taps.
  await button(page, 'End the round').click({ force: true });

  await expect(timer(page)).toBeVisible();
});

test('the screen is kept awake while the clock runs', async ({ page }) => {
  await fakeWakeLock(page);
  await reachRound(page);
  await expect.poll(() => held(page)).toBe(1);

  await tap(page, 'Pause');
  await expect.poll(() => held(page)).toBe(0);

  await button(page, 'Continue').click();
  await expect.poll(() => held(page)).toBe(1);

  await setVisibility(page, 'hidden');
  await dropLocks(page);
  await setVisibility(page, 'visible');
  await expect.poll(() => held(page)).toBe(1);

  await tap(page, 'End the round');
  await expect.poll(() => held(page)).toBe(0);
});

for (const [kind, script] of [
  ['has no wake lock', () => Reflect.deleteProperty(Navigator.prototype, 'wakeLock')],
  [
    'refuses the wake lock',
    () => {
      Object.defineProperty(navigator, 'wakeLock', {
        value: { request: () => Promise.reject(new DOMException('no', 'NotAllowedError')) },
      });
    },
  ],
] as const) {
  test(`a round works without errors in a browser that ${kind}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.addInitScript(script);
    await page.reload();

    await reachRound(page, 1);
    await setVisibility(page, 'hidden');
    await setVisibility(page, 'visible');
    await tap(page, 'Pause');
    await button(page, 'Continue').click();
    await page.clock.runFor(60_000);

    await expect(accusation(page)).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('the round and the accusation follow the design', async ({ page }, testInfo) => {
  const pc = testInfo.project.name === 'pc';
  await reachRound(page);

  await expect(page.getByRole('main')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(timer(page)).toHaveCSS('color', 'rgb(255, 198, 26)');
  await expect(timer(page)).toHaveCSS('font-size', pc ? '232px' : '176px');
  await expect(page.getByText('Put the phone where everyone can see it')).toBeVisible({
    visible: !pc,
  });
  await expect(page.getByText('Ask one player a question.')).toBeVisible({ visible: !pc });
  await expect(page.getByText('Spy, you can stop the clock')).toBeVisible();
  const end = await button(page, 'End the round').boundingBox();
  if (!end) throw new Error('the button is not shown');
  if (!pc) expect(end.y + end.height).toBe(812);
  await expectNoOverflow(page);
  await attach(page, testInfo, 'round screen');

  await tap(page, 'End the round');
  await expect(accusation(page)).toHaveCSS('font-size', '88px');
  await expectNoOverflow(page);
  await attach(page, testInfo, 'accuse screen');
});

test('the longest time and the longest name fit', async ({ page, viewport }) => {
  if (!viewport) throw new Error('the page has no viewport');
  await reachRound(page, 30, ['W'.repeat(20), 'Marko', 'Petra']);

  await expect(timer(page)).toHaveText('30:00');
  await expectNoOverflow(page);
  const time = await timer(page).evaluate((element) => ({
    needed: element.scrollWidth,
    given: element.clientWidth,
  }));
  expect(time.needed).toBeLessThanOrEqual(time.given);
  const end = await button(page, 'End the round').boundingBox();
  if (!end) throw new Error('the button is not shown');
  expect(end.y + end.height).toBeLessThanOrEqual(viewport.height);
});
