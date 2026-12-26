const svg = (body, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;

export const icons = {
  play: svg('<path fill="currentColor" d="M7 4.2c0-1.2 1.3-2 2.4-1.3l11.2 7.7c.9.6.9 2 0 2.6L9.4 20.9C8.300 21.700 7 20.900 7 19.700z"/>'),
  update: svg('<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/>'),
  rotate: svg(
    '<rect x="33" y="14" width="34" height="60" rx="7" fill="none" stroke="currentColor" stroke-width="5" opacity=".35"/>'
    + '<g class="rotate-phone"><rect x="33" y="14" width="34" height="60" rx="7" fill="#ffb347" stroke="#fff" stroke-width="5"/><circle cx="50" cy="66" r="2.500" fill="#fff"/></g>'
    + '<path d="M14 62a38 38 0 0 0 22 26M36 88l-11 1M36 88l-4-10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    '0 0 100 100',
  ),
};
