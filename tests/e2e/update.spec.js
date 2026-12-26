import { test, expect } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('a phone with the old version gets the new one with one tap', async ({ page }) => {
  const site = mkdtempSync(join(tmpdir(), 'chaos-city-site-'));
  const deploy = (commit) => execFileSync('node', ['tools/build-site.mjs', commit, site]);
  deploy('aaaaaaa');
  const server = spawn('node', ['tools/serve.mjs', site, '4199']);
  try {
    await new Promise((done) => { server.stdout.once('data', done); });
    await page.goto('http://localhost:4199/?lang=en');
    await page.locator('.start .play').tap();
    await expect(page.locator('.hud')).toBeVisible();

    deploy('bbbbbbb');
    // Coming back to the game after another app
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.waitForTimeout(300);
    await expect(page.locator('.update')).toBeHidden();
    await expect(page.locator('.hud')).toBeVisible();
    await page.locator('.small').tap();
    await expect(page.locator('.version')).toHaveText('aaaaaaa');
    await page.locator('.update').tap();

    await page.locator('.start.ready').waitFor();
    await expect(page.locator('.update')).toBeHidden();
    await page.locator('.start .play').tap();
    await page.locator('.small').tap();
    await expect(page.locator('.version')).toHaveText('bbbbbbb');
  } finally {
    server.kill();
    rmSync(site, { recursive: true });
  }
});
