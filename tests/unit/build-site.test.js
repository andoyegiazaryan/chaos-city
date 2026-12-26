import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('the site keeps its code in a folder named after the commit', () => {
  const out = mkdtempSync(join(tmpdir(), 'chaos-city-'));
  try {
    execFileSync('node', ['tools/build-site.mjs', 'abc1234def5678', out]);
    const page = readFileSync(join(out, 'index.html'), 'utf8');
    assert.ok(!page.includes('./src/'));
    assert.deepEqual(JSON.parse(readFileSync(join(out, 'version.json'))), { version: 'abc1234' });
    for (const [, file] of page.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) assert.ok(existsSync(join(out, file)), file);
  } finally {
    rmSync(out, { recursive: true });
  }
});
