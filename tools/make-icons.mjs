// Draws the app icons: node tools/make-icons.mjs
// A changed icon needs a new file name, so raise the number here, in index.html and in the manifest.
import { webkit } from '@playwright/test';

const NAME = 'v1';
const drawing = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#2b1645"/><stop offset=".5" stop-color="#c53a78"/><stop offset="1" stop-color="#ffb347"/></linearGradient>
    <linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffe27a"/><stop offset="1" stop-color="#ff8a4c"/></linearGradient>
  </defs>
  <rect width="100" height="100" fill="url(#sky)"/>
  <circle cx="50" cy="46" r="27" fill="url(#sun)"/>
  <path fill="#5a2160" d="M0 74V44h12V32h14v18h8V60h32V46h8V28h12v14h14v32z"/>
  <path fill="#1c0d33" d="M0 72h100v28H0z"/>
  <path fill="#b8ff3c" d="M20 80V67c0-3 2-5 5-6l5-1 7-11c1-2 3-3 5-3h16c2 0 4 1 5 3l7 11 5 1c3 1 5 3 5 6v13z"/>
  <path fill="#2b1645" d="M37 60l5-8c.5-1 1-1 2-1h12c1 0 1.500 0 2 1l5 8z"/>
  <path fill="#fff" d="M26 66h9v5h-9zM65 66h9v5h-9z"/>
  <path fill="#5d9a00" d="M20 76h60v6H20z"/>
  <rect x="24" y="80" width="13" height="9" rx="2.500" fill="#0d0619"/><rect x="63" y="80" width="13" height="9" rx="2.500" fill="#0d0619"/>
</svg>`;

const browser = await webkit.launch();
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${drawing}`);
  await page.screenshot({ path: `assets/icons/icon-${size}-${NAME}.png` });
}
await browser.close();
