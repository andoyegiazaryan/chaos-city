import { test, expect } from '@playwright/test';

let problems;
test.beforeEach(({ page }) => {
  problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
});
test.afterEach(() => expect(problems).toEqual([]));

async function startGame(page, lang = 'en') {
  await page.goto(`/?test=1&lang=${lang}`);
  await page.locator('.start .play').tap();
  await expect(page.locator('.hud')).toBeVisible();
}

/** Playwright can only tap with one finger, so send the finger events ourselves. */
const finger = (page, type, id, x, y) => page.evaluate(([type, id, x, y]) => {
  document.querySelector('.controls').dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
}, [type, id, x, y]);
const middle = async (page, selector) => {
  const b = await page.locator(selector).boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
};
const read = (page) => page.evaluate(() => {
  const { state, input } = window.__game;
  const { x, z, heading, speed } = state.cars[0];
  return { x, z, heading, speed, time: state.time, gas: input.gas, brake: input.brake, steer: input.steer, looking: input.looking };
});
const setHidden = (page, hidden) => page.evaluate((hidden) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);

test('from the link to driving in less than 10 seconds', async ({ page }) => {
  const from = Date.now();
  await startGame(page);
  await finger(page, 'pointerdown', 1, ...await middle(page, '.gas'));
  await expect.poll(async () => (await read(page)).speed).toBeGreaterThan(3);
  expect(Date.now() - from).toBeLessThan(10000);
});

test('gas and steering work together with two fingers', async ({ page }) => {
  await startGame(page);
  const before = await read(page);
  await finger(page, 'pointerdown', 1, ...await middle(page, '.gas'));
  await finger(page, 'pointerdown', 2, 150, 300);
  await finger(page, 'pointermove', 2, 215, 300);
  await expect.poll(async () => (await read(page)).heading).toBeLessThan(before.heading - 0.3);
  const now = await read(page);
  expect(now.gas).toBe(true);
  expect(now.steer).toBe(1);
  await page.screenshot({ path: 'screenshots/touch.png' });

  // One finger up must not change the other one.
  await finger(page, 'pointerup', 2, 215, 300);
  expect(await read(page)).toMatchObject({ gas: true, steer: 0 });
  // The thumb slides from gas to brake.
  await finger(page, 'pointermove', 1, ...await middle(page, '.brake'));
  expect(await read(page)).toMatchObject({ gas: false, brake: true });
  await finger(page, 'pointercancel', 1, 0, 0);
  expect(await read(page)).toMatchObject({ gas: false, brake: false });
});

test('a phone call pauses, frees all buttons and simulates nothing', async ({ page }) => {
  await startGame(page);
  await finger(page, 'pointerdown', 1, ...await middle(page, '.gas'));
  await finger(page, 'pointerdown', 2, 150, 300);
  await finger(page, 'pointermove', 2, 215, 300);
  await expect.poll(async () => (await read(page)).speed).toBeGreaterThan(2);
  await setHidden(page, true);
  const { time } = await read(page);
  await page.waitForTimeout(700);
  await setHidden(page, false);
  await expect(page.locator('.pause-menu')).toBeVisible();
  expect(await read(page)).toMatchObject({ time, gas: false, steer: 0, looking: false });
  await page.locator('.continue').tap();
  await expect(page.locator('.pause-menu')).toBeHidden();
  await expect.poll(async () => (await read(page)).time).toBeGreaterThan(time);
  expect((await read(page)).time).toBeLessThan(time + 3);
  expect((await read(page)).gas).toBe(false);
});

test('portrait pauses and landscape goes on', async ({ page }) => {
  await startGame(page);
  const { width, height } = page.viewportSize();
  await page.setViewportSize({ width: height, height: width });
  await expect(page.locator('.rotate')).toBeVisible();
  const { time } = await read(page);
  await page.waitForTimeout(300);
  expect((await read(page)).time).toBe(time);
  await page.setViewportSize({ width, height });
  await expect.poll(async () => (await read(page)).time).toBeGreaterThan(time);
});

test('dragging on the right turns the camera, and it comes back', async ({ page }) => {
  await startGame(page);
  await finger(page, 'pointerdown', 5, 600, 100);
  await finger(page, 'pointermove', 5, 700, 100);
  const look = () => page.evaluate(() => window.__game.state.players[0].look);
  await expect.poll(look).toBeLessThan(-0.5);
  await finger(page, 'pointerup', 5, 700, 100);
  await expect.poll(look, { timeout: 6000 }).toBeGreaterThan(-0.05);
});

for (const lang of ['hy', 'ru', 'en']) {
  test(`pause menu in ${lang}: nothing is cut or on top of something else`, async ({ page }) => {
    // The narrowest supported phone in Safari, with the address bar.
    await page.setViewportSize({ width: 667, height: 320 });
    await page.route('**/version.json', (route) => route.fulfill({ json: { version: 'abc1234' } }));
    await startGame(page, lang);
    await expect(page.locator('.update')).toBeHidden();
    await page.locator('.small').tap();
    await expect(page.locator('.update')).toBeVisible();
    await page.screenshot({ path: `screenshots/pause-${lang}.png` });
    const bad = await page.evaluate(() => {
      const list = [...document.querySelectorAll('.pause-menu h2, .pause-menu button, .update')].map((el) => ({ el, r: el.getBoundingClientRect() }));
      const out = [];
      for (const { el, r } of list) {
        const name = el.textContent.trim();
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(`outside: ${name}`);
        if (el.scrollWidth > el.clientWidth + 1) out.push(`cut: ${name}`);
        for (const o of list) {
          if (o.el !== el && r.left < o.r.right - 1 && r.right > o.r.left + 1 && r.top < o.r.bottom - 1 && r.bottom > o.r.top + 1) out.push(`overlap: ${name} / ${o.el.textContent.trim()}`);
        }
      }
      return out;
    });
    expect(bad).toEqual([]);
  });
}

test('language and sound change in the pause menu without losing the game', async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => window.__game.setCar(30, 0));
  await page.locator('.small').tap();
  await page.getByRole('button', { name: 'Հայերեն' }).tap();
  await expect(page.locator('.pause-menu h2')).toHaveText('Դադար');
  await page.locator('.sound').tap();
  await expect(page.locator('.sound')).toHaveAttribute('aria-pressed', 'false');
  expect((await read(page)).x).toBeCloseTo(30, 0);
  await page.reload();
  await page.locator('.start .play').tap();
  await page.locator('.small').tap();
  await expect(page.locator('.pause-menu h2')).toHaveText('Դադար');
  await expect(page.locator('.sound')).toHaveAttribute('aria-pressed', 'false');
});

test('holding the version for 3 seconds shows the debug panel', async ({ page }) => {
  await startGame(page);
  await page.locator('.small').tap();
  await page.locator('.version').dispatchEvent('pointerdown');
  await page.waitForTimeout(1500);
  await expect(page.locator('.debug')).toBeHidden();
  await expect(page.locator('.debug')).toBeVisible({ timeout: 3000 });
  await expect(page.locator('.debug')).toContainText('iOS');
  await page.locator('.continue').tap();
  await page.waitForTimeout(3500);
  await expect(page.locator('.debug')).toContainText(/FPS [1-9]/);
  await page.screenshot({ path: 'screenshots/debug.png' });
});

test('every place stays below 150 draw calls and 200,000 triangles', async ({ page }) => {
  await startGame(page);
  const most = await page.evaluate(async () => {
    const { setCar, view, world } = window.__game;
    let calls = 0;
    let triangles = 0;
    for (const x of world.roadsX) for (const z of world.roadsZ) for (let h = 0; h < 8; h++) {
      setCar(x, z, (h * Math.PI) / 4);
      view.draw(1, 0.016);
      calls = Math.max(calls, view.stats.calls);
      triangles = Math.max(triangles, view.stats.triangles);
    }
    return { calls, triangles };
  });
  console.log('most:', most);
  expect(most.calls).toBeLessThan(150);
  expect(most.triangles).toBeLessThan(200000);
});

test('the test tools are hidden from players', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start.ready').waitFor();
  expect(await page.evaluate(() => '__game' in window)).toBe(false);
});
