import {
  type CDPSession,
  expect,
  type Locator,
  type Page,
  test as base,
  type TestInfo,
} from '@playwright/test';
import { LOCATIONS } from '../src/game/locations';

const names = ['Ana', 'Marko', 'Petra'];
const START_TIME = new Date('2026-01-01T12:00:00Z');
const FIRST_LOCATION = LOCATIONS[0] ?? '';
const LOCATION_HINT = 'One player does not know this. Prove you belong without naming it.';
const APP_NAME = 'Spy at the Table';
const SPY_HINT = 'Everyone else knows the location. Blend in and work it out.';

interface Finger {
  down: (x: number, y: number) => Promise<void>;
  move: (x: number, y: number) => Promise<void>;
  up: () => Promise<void>;
}

// One finger on the phone, the main mouse button on the PC.
const test = base.extend<{ finger: Finger; cdp: CDPSession }>({
  cdp: async ({ page }, provide) => {
    await provide(await page.context().newCDPSession(page));
  },
  finger: async ({ page, cdp, hasTouch }, provide) => {
    const touch = async (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: [number, number]) => {
      await cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: at ? [{ x: at[0], y: at[1] }] : [],
      });
    };
    await provide(
      hasTouch
        ? {
            down: (x, y) => touch('touchStart', [x, y]),
            move: (x, y) => touch('touchMove', [x, y]),
            up: () => touch('touchEnd'),
          }
        : {
            down: async (x, y) => {
              await page.mouse.move(x, y);
              await page.mouse.down();
            },
            move: (x, y) => page.mouse.move(x, y, { steps: 5 }),
            up: () => page.mouse.up(),
          },
    );
  },
});

const holdButton = (page: Page) => page.getByRole('button', { name: /^(Hold to|Let go to hide$)/ });
const fiveSeconds = (page: Page) =>
  page.getByRole('button', { name: "Can't hold? Show it for 5 seconds" });
const doneButton = (page: Page) => page.getByRole('button', { name: /^Done/ });

async function openCard(page: Page, name: string) {
  await page.clock.runFor(500);
  await page.getByRole('button', { name: `I am ${name}, I have it` }).click();
  await expect(holdButton(page)).toBeFocused();
  await page.clock.runFor(500);
}

// Math.random always gives 0, so the first player is the spy and the first location is dealt.
async function startRound(page: Page) {
  const field = page.getByRole('textbox', { name: 'Player name' });
  for (const name of names) {
    await field.fill(name);
    await field.press('Enter');
  }
  await page.getByRole('button', { name: 'Start the round' }).click();
}

async function passOn(page: Page) {
  await page.clock.runFor(500);
  await doneButton(page).click();
}

async function openLocationCard(page: Page) {
  await startRound(page);
  await openCard(page, 'Ana');
  await look(page);
  await passOn(page);
  await openCard(page, 'Marko');
}

async function look(page: Page) {
  await fiveSeconds(page).click();
  await page.clock.runFor(5000);
  await expectHidden(page);
}

async function centre(target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('it is not shown');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function press(page: Page, finger: Finger) {
  const { x, y } = await centre(holdButton(page));
  await finger.down(x, y);
}

const locationCard = (page: Page) => page.getByRole('heading', { name: FIRST_LOCATION });
const spyCard = (page: Page) => page.getByRole('heading', { name: 'Spy', exact: true });

// Reads the whole page, not only what is visible.
async function expectHidden(page: Page) {
  await expect(page.getByText('You are')).toHaveCount(0);
  await expect(page).toHaveTitle(APP_NAME);
  // The app name holds the word "Spy". Only the page title may say it, and only word for word.
  const html = (await page.content()).replace(`<title>${APP_NAME}</title>`, '');
  // The scripts and styles that the dev server adds are not the page the players see.
  const text = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
  for (const secret of [...LOCATIONS, 'spy', LOCATION_HINT, SPY_HINT]) {
    expect(text.toLowerCase()).not.toContain(secret.toLowerCase());
  }
}

async function attach(page: Page, testInfo: TestInfo, name: string) {
  const path = testInfo.outputPath(`${name}.png`);
  await page.screenshot({ path });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.clock.install({ time: START_TIME });
  await page.goto('/');
  await page.clock.pauseAt(new Date(START_TIME.getTime() + 60_000));
});

test('the spy card shows only while the button is held', async ({ page, finger }) => {
  await startRound(page);
  await openCard(page, 'Ana');
  await expectHidden(page);

  await press(page, finger);
  await expect(page.getByText('You are the', { exact: true })).toBeVisible();
  await expect(spyCard(page)).toBeVisible();
  await expect(page.getByText(SPY_HINT)).toBeVisible();
  await expect(page.getByRole('main')).not.toContainText(FIRST_LOCATION);
  await page.clock.runFor(60_000);
  await expect(spyCard(page)).toBeVisible();

  await finger.up();
  await expectHidden(page);
});

test('every other player sees the location', async ({ page, finger }) => {
  await openLocationCard(page);
  for (const name of ['Marko', 'Petra']) {
    if (name === 'Petra') {
      await passOn(page);
      await openCard(page, name);
    }
    await expectHidden(page);

    await press(page, finger);
    await expect(page.getByText('You are at the', { exact: true })).toBeVisible();
    await expect(locationCard(page)).toBeVisible();
    await expect(page.getByText(LOCATION_HINT)).toBeVisible();
    await expect(page.getByRole('main')).not.toContainText('Spy');

    await finger.up();
    await expectHidden(page);
  }
});

test('the spy is the player who was dealt it, not the first player or first asker', async ({
  page,
  finger,
}) => {
  // Out of 3 players: the location, then the spy (Marko), then who asks first (Petra).
  await page.evaluate(() => {
    const picks = [0, 0.5, 0.9];
    Math.random = () => picks.shift() ?? 0;
  });
  await startRound(page);

  for (const name of names) {
    await openCard(page, name);
    await press(page, finger);
    await expect(name === 'Marko' ? spyCard(page) : locationCard(page)).toBeVisible();
    await finger.up();
    await expectHidden(page);
    if (name !== 'Petra') await passOn(page);
  }
});

test('sliding off the button keeps the card until the finger lifts', async ({ page, finger }) => {
  await startRound(page);
  await openCard(page, 'Ana');

  await press(page, finger);
  await finger.move(30, 60);
  await finger.move(30, 300);
  await expect(spyCard(page)).toBeVisible();

  await finger.up();
  await expectHidden(page);
});

test('holding the space bar shows the card, and Enter does not', async ({ page }) => {
  await startRound(page);
  await openCard(page, 'Ana');

  await page.keyboard.press('Enter');
  await expectHidden(page);

  await page.keyboard.down('Space');
  await page.keyboard.down('Space'); // a held key repeats
  await expect(spyCard(page)).toBeVisible();
  await page.keyboard.up('Space');
  await expectHidden(page);
});

test('a space bar still held from before does not open the card', async ({ page }) => {
  await startRound(page);
  await page.keyboard.down('Space');
  await page.clock.runFor(15_000);
  await expect(holdButton(page)).toBeFocused();
  await page.clock.runFor(500);

  await page.keyboard.down('Space');

  await expectHidden(page);
});

test('moving focus away with Tab hides the card', async ({ page }) => {
  await startRound(page);
  await openCard(page, 'Ana');

  await page.keyboard.down('Space');
  await expect(spyCard(page)).toBeVisible();
  await page.keyboard.press('Tab');

  await expectHidden(page);
});

test('only the main mouse button holds', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'a phone has no mouse buttons');
  await startRound(page);
  await openCard(page, 'Ana');
  const { x, y } = await centre(holdButton(page));
  await page.mouse.move(x, y);

  for (const button of ['right', 'middle'] as const) {
    await page.mouse.down({ button });
    await expectHidden(page);
    await page.mouse.up({ button });
  }

  // Letting go of the main button hides the card, also while another one is still down.
  await page.mouse.down();
  await expect(spyCard(page)).toBeVisible();
  await page.mouse.down({ button: 'right' });
  await page.mouse.up();
  await expectHidden(page);
  await page.mouse.up({ button: 'right' });
});

for (const event of ['blur', 'visibilitychange', 'pagehide'] as const) {
  for (const way of ['held', 'shown for 5 seconds'] as const) {
    test(`${event} hides a card that is ${way}`, async ({ page, finger }) => {
      await startRound(page);
      await openCard(page, 'Ana');
      if (way === 'held') await press(page, finger);
      else await fiveSeconds(page).click();
      await expect(spyCard(page)).toBeVisible();

      // The browser may freeze or photograph the page right after the event, so the card has to be
      // gone before the event is over.
      const cardLeft = await page.evaluate((type) => {
        const target = type === 'visibilitychange' ? document : window;
        target.dispatchEvent(new Event(type));
        return document.body.textContent.includes('You are');
      }, event);

      expect(cardLeft).toBe(false);
      await expectHidden(page);
      await expect(doneButton(page)).toBeVisible();
      if (way === 'held') await finger.up();
      await expectHidden(page);
    });
  }
}

test('a cancelled touch hides the card', async ({ page, finger, cdp, hasTouch }) => {
  test.skip(!hasTouch, 'a mouse press is not cancelled');
  await startRound(page);
  await openCard(page, 'Ana');
  await press(page, finger);
  await expect(spyCard(page)).toBeVisible();

  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });

  await expectHidden(page);
});

test('the 5 second option hides the card by itself, every time', async ({ page }) => {
  await startRound(page);
  await openCard(page, 'Ana');

  for (let time = 0; time < 2; time++) {
    await fiveSeconds(page).click();
    await expect(spyCard(page)).toBeVisible();
    await page.clock.runFor(4900);
    await expect(spyCard(page)).toBeVisible();
    await page.clock.runFor(100);
    await expectHidden(page);
    await expect(doneButton(page)).toBeVisible();
  }
});

test('pressing the 5 second option again starts 5 new seconds', async ({ page }) => {
  await startRound(page);
  await openCard(page, 'Ana');

  await fiveSeconds(page).click();
  await page.clock.runFor(3000);
  await fiveSeconds(page).click();
  await page.clock.runFor(4900);
  await expect(spyCard(page)).toBeVisible();
  await page.clock.runFor(100);

  await expectHidden(page);
});

test('the hold button takes over from the 5 seconds', async ({ page, finger }) => {
  await startRound(page);
  await openCard(page, 'Ana');

  await fiveSeconds(page).click();
  await page.clock.runFor(1000);
  await press(page, finger);
  await page.clock.runFor(10_000);
  await expect(spyCard(page)).toBeVisible();
  await finger.up();
  await expectHidden(page);

  await fiveSeconds(page).click();
  await press(page, finger);
  await finger.up();
  await expectHidden(page);
});

test('"Done" appears only after the first look is over', async ({ page, finger }) => {
  await startRound(page);
  await openCard(page, 'Ana');
  await expect(doneButton(page)).toHaveCount(0);

  await press(page, finger);
  await expect(spyCard(page)).toBeVisible();
  await expect(doneButton(page)).toHaveCount(0);
  await finger.up();

  await expect(doneButton(page)).toBeVisible();
});

test('"Done" ignores a tap in the moment after the card hides', async ({ page, finger }) => {
  await startRound(page);
  await openCard(page, 'Ana');
  await press(page, finger);
  await finger.up();

  const { x, y } = await centre(doneButton(page));
  await finger.down(x, y);
  await finger.up();

  await expect(doneButton(page)).toBeVisible();
});

test('the next player starts with a hidden card and no "Done"', async ({ page }) => {
  await openLocationCard(page);

  await expectHidden(page);
  await expect(doneButton(page)).toHaveCount(0);
});

test('"Done, start the round" leaves no card behind', async ({ page }) => {
  await openLocationCard(page);
  await look(page);
  await passOn(page);
  await openCard(page, 'Petra');
  await look(page);

  await page.clock.runFor(500);
  await page.getByRole('button', { name: 'Done, start the round' }).click();

  await expect(page.getByRole('timer')).toBeVisible();
  // The round screen speaks to the spy, so the whole-page check for that word does not fit here.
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

test('back, forward and refresh do not bring the card back', async ({ page, finger }) => {
  const historyLength = await page.evaluate(() => history.length);
  await startRound(page);
  await openCard(page, 'Ana');
  await press(page, finger);
  await expect(spyCard(page)).toBeVisible();

  // No screen has an address of its own that Back could return to.
  expect(await page.evaluate(() => history.length)).toBe(historyLength);
  await page.goBack();
  await page.goForward();
  await finger.up();
  await expectHidden(page);

  await page.reload();
  await expect(holdButton(page)).toBeVisible();
  await expectHidden(page);
});

test('a long press selects no text and opens no menu', async ({ page, finger }) => {
  await startRound(page);
  await openCard(page, 'Ana');
  await page.evaluate(() => {
    window.addEventListener('contextmenu', (event) => {
      document.documentElement.dataset.menu = event.defaultPrevented ? 'prevented' : 'opened';
    });
  });
  await expect(holdButton(page)).toHaveCSS('user-select', 'none');

  await press(page, finger);
  await finger.move(30, 60);
  await finger.up();
  await holdButton(page).click({ button: 'right' });

  await expect(page.locator('html')).toHaveAttribute('data-menu', 'prevented');
  expect(await page.evaluate(() => String(window.getSelection()))).toBe('');
});

test('both cards have the same layout', async ({ page, finger }, testInfo) => {
  const measure = async (heading: Locator, hint: string) => {
    const parts = [heading, page.getByText(hint), holdButton(page)];
    return Promise.all(
      parts.map(async (part) => {
        const box = await part.boundingBox();
        const style = await part.evaluate((element) => {
          const { fontSize, fontWeight, lineHeight, color } = getComputedStyle(element);
          return { fontSize, fontWeight, lineHeight, color };
        });
        return { x: box?.x, y: box?.y, ...style };
      }),
    );
  };

  await startRound(page);
  await openCard(page, 'Ana');
  await attach(page, testInfo, 'before looking');
  await press(page, finger);
  const spy = await measure(spyCard(page), SPY_HINT);
  await attach(page, testInfo, 'spy card');
  await finger.up();
  await expectHidden(page);
  await attach(page, testInfo, 'after looking');
  await passOn(page);
  await openCard(page, 'Marko');
  await press(page, finger);
  const location = await measure(locationCard(page), LOCATION_HINT);
  await attach(page, testInfo, 'location card');

  expect(location).toEqual(spy);
  expect(spy[0]).toMatchObject({ color: 'rgb(21, 23, 28)' });
  if (testInfo.project.name === 'pc') expect(spy[0]).toMatchObject({ fontSize: '72px' });
});

test('every location fits in the same two lines', async ({ page, finger, hasTouch }) => {
  // The narrowest phones are harder than the one in the design.
  if (hasTouch) await page.setViewportSize({ width: 320, height: 700 });
  await openLocationCard(page);
  await press(page, finger);
  await expect(locationCard(page)).toBeVisible();

  const moved = await locationCard(page).evaluate((heading, locations) => {
    const hint = heading.nextElementSibling;
    const top = hint?.getBoundingClientRect().top;
    return locations.filter((location) => {
      heading.textContent = location;
      return hint?.getBoundingClientRect().top !== top || heading.scrollWidth > heading.clientWidth;
    });
  }, LOCATIONS);

  expect(moved).toEqual([]);
});

test('the words after looking follow the design', async ({ page, finger }, testInfo) => {
  const pc = testInfo.project.name === 'pc';
  await startRound(page);
  await openCard(page, 'Ana');
  await press(page, finger);
  await expect(page.getByRole('button', { name: 'Let go to hide' })).toBeVisible();
  await finger.up();

  if (pc) {
    await expect(
      page.getByRole('heading', { name: 'Ana, only you should be looking' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Hold to see your card' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Done, call Marko' })).toBeVisible();
  } else {
    await expect(page.getByRole('heading', { name: 'Got it, Ana?' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Hold to look again' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Done, pass to Marko' })).toBeVisible();
  }
});
