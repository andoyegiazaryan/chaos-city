import { test, expect } from '@playwright/test';

const WORDS = { hy: ['Խաղալ', 'Պտտիր հեռախոսը'], ru: ['Играть', 'Поверни телефон'], en: ['Play', 'Rotate your phone'] };

let problems;
test.beforeEach(({ page }) => {
  problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
});
test.afterEach(() => expect(problems).toEqual([]));

for (const [lang, [play, rotate]] of Object.entries(WORDS)) {
  test(`start and rotate screens in ${lang}`, async ({ page }) => {
    await page.goto(`/?lang=${lang}`);
    await expect(page.locator('.start .play')).toHaveText(play);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('.rotate')).toBeHidden();
    await page.screenshot({ path: `screenshots/start-${lang}.png` });

    const { width, height } = page.viewportSize();
    await page.setViewportSize({ width: height, height: width });
    await expect(page.locator('.rotate p')).toHaveText(rotate);
    await page.screenshot({ path: `screenshots/rotate-${lang}.png` });
  });
}

test('changing the language needs no reload and is remembered', async ({ page }) => {
  await page.goto('/?lang=en');
  await page.evaluate(() => { window.notReloaded = true; });
  await page.getByRole('button', { name: 'Русский' }).tap();
  await expect(page.locator('.start .play')).toHaveText('Играть');
  expect(await page.evaluate(() => window.notReloaded)).toBe(true);
  await page.locator('.start.ready').waitFor();
  await page.reload();
  await expect(page.locator('.start .play')).toHaveText('Играть');
});

test('the game works when saving is not possible', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
  });
  await page.goto('/?lang=hy');
  await expect(page.locator('.start .play')).toHaveText('Խաղալ');
});

test('a new version shows the update button, the same version does not', async ({ page }) => {
  await page.goto('/?lang=en');
  await page.locator('.start.ready').waitFor();
  await expect(page.locator('.update')).toBeHidden();
  await page.route('**/version.json', (route) => route.fulfill({ json: { version: 'abc1234' } }));
  await page.reload();
  await expect(page.locator('.update')).toBeVisible();
  await page.screenshot({ path: 'screenshots/update.png' });
});
