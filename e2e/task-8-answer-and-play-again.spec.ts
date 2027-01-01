import { expect, type Page, test, type TestInfo } from '@playwright/test';
import { LOCATIONS } from '../src/game/locations';

const names = ['Ana', 'Marko', 'Petra'];
const START_TIME = new Date('2026-01-01T12:00:00Z');

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });

// A screen ignores taps in its first half second, and the clock stands still until it is moved.
async function tap(page: Page, name: string) {
  await page.clock.runFor(500);
  await button(page, name).click();
}

// The deal asks for the location, then the spy, then who asks first.
async function dealNext(
  page: Page,
  location: string,
  spyIndex: number,
  playerCount = names.length,
) {
  const values = [
    (LOCATIONS.indexOf(location) + 0.5) / LOCATIONS.length,
    (spyIndex + 0.5) / playerCount,
    0,
  ];
  await page.evaluate((deal) => {
    Math.random = () => deal.shift() ?? 0;
  }, values);
}

async function addPlayers(page: Page, players: string[]) {
  const field = page.getByRole('textbox', { name: 'Player name' });
  for (const name of players) {
    await field.fill(name);
    await field.press('Enter');
  }
}

/** Goes from the first handover, through every card and the round, to the accusation. */
async function reachAccusation(page: Page, players = names) {
  for (const [index, name] of players.entries()) {
    await tap(page, `I am ${name}, I have it`);
    await tap(page, "Can't hold? Show it for 5 seconds");
    await page.clock.runFor(5000);
    await page.clock.runFor(500);
    await page.getByRole('button', { name: /^Done/ }).click();
    if (index < players.length - 1) await expect(page.getByText('Pass the phone to')).toBeVisible();
  }
  await tap(page, 'End the round');
  await expect(heading(page, 'Who is the spy?')).toBeVisible();
}

async function playRound(page: Page, location: string, spyIndex: number, players = names) {
  await addPlayers(page, players);
  await dealNext(page, location, spyIndex, players.length);
  await button(page, 'Start the round').click();
  await reachAccusation(page, players);
}

async function expectAnswer(page: Page, spy: string, location: string) {
  await expect(page.getByText('The spy was')).toBeVisible();
  await expect(heading(page, spy)).toBeVisible();
  await expect(page.getByText('The location was')).toBeVisible();
  await expect(page.getByText(location, { exact: true })).toBeVisible();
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

test('the accuse screen has neither the spy nor the location', async ({ page }) => {
  await playRound(page, 'Hospital', 1);

  await expect(page.getByText('Take turns to accuse one player.')).toBeVisible();
  await expect(page.getByText('No agreement after a full circle? The spy wins.')).toBeVisible();
  const source = await page.locator('body').innerHTML();
  for (const secret of [...names, 'Hospital']) expect(source).not.toContain(secret);
  expect(await page.title()).not.toContain('Hospital');
  expect(page.url()).not.toContain('Hospital');
});

test('two rounds with the same group show what was dealt each time', async ({ page }) => {
  await playRound(page, 'Hospital', 1);
  await tap(page, 'Show the answer');
  await expectAnswer(page, 'Marko', 'Hospital');

  await dealNext(page, 'Bank', 2);
  await tap(page, 'Play again, same players');
  await expect(page.getByText('Player 1 of 3')).toBeVisible();
  await reachAccusation(page);
  await tap(page, 'Show the answer');

  await expectAnswer(page, 'Petra', 'Bank');
  await expect(page.getByText('Hospital')).toHaveCount(0);
});

test('"Change players" keeps the names and the round length', async ({ page }) => {
  await button(page, 'One minute less').click();
  await playRound(page, 'Hospital', 0);
  await tap(page, 'Show the answer');

  await tap(page, 'Change players');

  await expect(heading(page, 'Who is playing?')).toBeVisible();
  await expect(page.getByRole('listitem')).toContainText(names);
  await expect(page.getByText('7 min')).toBeVisible();
  await tap(page, 'Start the round');
  await expect(page.getByText('Pass the phone to')).toBeVisible();
});

// Without force, the test would wait until the screen takes taps.
test('a double tap on "End the round" does not show the answer', async ({ page }) => {
  await playRound(page, 'Hospital', 1);

  await button(page, 'Show the answer').click({ force: true });

  await expect(heading(page, 'Who is the spy?')).toBeVisible();
});

test('a double tap on "Show the answer" does not leave the answer', async ({ page }) => {
  await playRound(page, 'Hospital', 1);
  await tap(page, 'Show the answer');

  await button(page, 'Play again, same players').click({ force: true });
  await button(page, 'Change players').click({ force: true });

  await expectAnswer(page, 'Marko', 'Hospital');
});

test('a double tap on "Change players" does not start a round', async ({ page }) => {
  await playRound(page, 'Hospital', 1);
  await tap(page, 'Show the answer');
  await tap(page, 'Change players');

  await button(page, 'Start the round').click({ force: true });

  await expect(heading(page, 'Who is playing?')).toBeVisible();
});

test('the accusation and the answer follow the design', async ({ page }, testInfo) => {
  const pc = testInfo.project.name === 'pc';
  await playRound(page, 'Hospital', 1);
  await page.clock.runFor(500);

  await expect(heading(page, 'Who is the spy?')).toHaveCSS('font-size', '88px');
  await expect(page.getByText('Take turns to accuse')).toHaveCSS('font-size', '22px');
  await expectNoOverflow(page);
  await attach(page, testInfo, 'accuse screen');

  await button(page, 'Show the answer').click();
  await page.clock.runFor(500);
  await expect(heading(page, 'Marko')).toHaveCSS('font-size', '96px');
  await expect(page.getByText('Hospital')).toHaveCSS('font-size', '64px');
  const again = await button(page, 'Play again, same players').boundingBox();
  const change = await button(page, 'Change players').boundingBox();
  if (!again || !change) throw new Error('the buttons are not shown');
  expect(change.y).toBe(again.y + again.height + 20);
  if (!pc) expect(change.y + change.height).toBe(812);
  await expectNoOverflow(page);
  await attach(page, testInfo, 'answer screen');
});

test('the longest name and the longest location fit', async ({ page, viewport }) => {
  if (!viewport) throw new Error('the page has no viewport');
  const longName = 'W'.repeat(20);
  const location = [...LOCATIONS].sort((a, b) => b.length - a.length)[0] ?? '';
  await playRound(page, location, 0, [longName, 'Marko', 'Petra']);
  await tap(page, 'Show the answer');

  await expectAnswer(page, longName, location);
  await expectNoOverflow(page);
  const change = await button(page, 'Change players').boundingBox();
  if (!change) throw new Error('the button is not shown');
  expect(change.y + change.height).toBeLessThanOrEqual(viewport.height);
});

// The widest of the one-word locations.
for (const location of ['Supermarket', 'Restaurant', 'Submarine', 'Cathedral']) {
  test(`"${location}" is not broken over two lines`, async ({ page }) => {
    await playRound(page, location, 1);
    await tap(page, 'Show the answer');

    const lines = await page.getByText(location, { exact: true }).evaluate((element) => {
      const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
      return Math.round(element.getBoundingClientRect().height / lineHeight);
    });

    expect(lines).toBe(1);
  });
}

for (const spy of ['MARIJA', 'Damjan']) {
  test(`a spy called ${spy} is not broken over two lines`, async ({ page }, testInfo) => {
    // The narrowest common phone, as well as the usual one.
    const widths = testInfo.project.name === 'pc' ? [1280] : [390, 360];
    await playRound(page, 'Hospital', 0, [spy, 'Marko', 'Petra']);
    await tap(page, 'Show the answer');

    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      const lines = await heading(page, spy).evaluate((element) => {
        const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
        return Math.round(element.getBoundingClientRect().height / lineHeight);
      });
      expect(lines).toBe(1);
    }
  });
}
