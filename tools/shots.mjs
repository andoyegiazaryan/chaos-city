// Takes pictures of places in the city for review: node tools/shots.mjs [names...]
import { webkit, devices } from '@playwright/test';

const SPOTS = {
  start: null,
  neon: [-60, 0, 2.4], crossing: [-60, -105, 0], park: [20, -60, Math.PI / 2], parking: [-82, 108, Math.PI],
  market: [8, 100, Math.PI / 2 + 0.6], sea: [100, 0, 0.7], alley: [-60, -20, 0.1],
};
// Places where the car drives for some seconds: x, z, heading, speed, steering, seconds
const DRIVES = {
  drift: [0, -60, 0, 29, 0.9, 0.9], smash: [52, 20, 0, 25, 0, 1.6], jump: [-82, 108, Math.PI, 26, 0, 1.15], boxes: [-36, 25, 0, 24, 0, 1.5],
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(SPOTS), ...Object.keys(DRIVES)];
const browser = await webkit.launch();
await Promise.all(names.map(async (name) => {
  const page = await (await browser.newContext(devices['iPhone 11 landscape'])).newPage();
  page.setDefaultTimeout(8000);
  page.on('console', (m) => { if (m.type() === 'error') console.log(name, m.text()); });
  page.on('pageerror', (e) => console.log(name, e.message));
  await page.goto('http://localhost:4173/?test=1&lang=en');
  await page.locator('.start.ready').waitFor();
  await page.locator('.start .play').tap();
  if (SPOTS[name]) await page.evaluate((s) => window.__game.setCar(...s), SPOTS[name]);
  if (DRIVES[name]) {
    const [x, z, heading, speed, steer, seconds] = DRIVES[name];
    await page.evaluate(([x, z, h, speed, steer]) => {
      const { setCar, state, input } = window.__game;
      setCar(x, z, h);
      Object.assign(state.cars[0], { vx: Math.sin(h) * speed, vz: Math.cos(h) * speed });
      Object.assign(input, { gas: true, steer });
    }, [x, z, heading, speed, steer]);
    await page.waitForTimeout(seconds * 1000);
  } else await page.waitForTimeout(500);
  await page.screenshot({ path: `screenshots/game-${name}.png` });
  console.log(name, JSON.stringify(await page.evaluate(() => window.__game.view.stats)));
}));
await browser.close();
