// Copies the game to _site/ for GitHub Pages: node tools/build-site.mjs <commit> [folder]
// The code goes to a folder named after the commit, so a phone never mixes old and new files.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const version = (process.argv[2] ?? '').slice(0, 7);
const out = process.argv[3] ?? '_site';
if (!/^[0-9a-f]{7}$/.test(version)) {
  console.error('Usage: node tools/build-site.mjs <commit> [folder]');
  process.exit(1);
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const item of ['vendor', 'assets', 'manifest.webmanifest']) await cp(item, join(out, item), { recursive: true });
await cp('src', join(out, `v-${version}`), { recursive: true });

const page = await readFile('index.html', 'utf8');
await writeFile(join(out, 'index.html'), page.replaceAll('./src/', `./v-${version}/`));
await writeFile(join(out, 'version.json'), JSON.stringify({ version }));
await writeFile(join(out, '.nojekyll'), '');
console.log(`Built ${out} for version ${version}`);
