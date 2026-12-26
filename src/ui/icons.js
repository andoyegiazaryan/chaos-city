const svg = (body, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;

export const icons = {
  play: svg('<path fill="currentColor" d="M7 4.2c0-1.2 1.3-2 2.4-1.3l11.2 7.7c.9.6.9 2 0 2.6L9.4 20.9C8.3 21.7 7 20.9 7 19.7z"/>'),
  pause: svg('<path fill="currentColor" d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/>'),
  gas: svg('<path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" d="M5 13l7-7 7 7M5 19.5l7-7 7 7"/>'),
  brake: svg('<path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" d="M5 8.5l7 7 7-7"/>'),
  steer: svg('<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M7 6l-5 6 5 6M17 6l5 6-5 6"/>'),
  soundOn: svg('<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M15.5 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>'),
  soundOff: svg('<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  update: svg('<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M20 12a8 8 0 1 1-2.5-5.8M20 3v4.5h-4.5"/>'),
  rotate: svg(
    '<rect x="33" y="14" width="34" height="60" rx="7" fill="none" stroke="currentColor" stroke-width="5" opacity=".35"/>'
    + '<g class="rotate-phone"><rect x="33" y="14" width="34" height="60" rx="7" fill="#ffb347" stroke="#fff" stroke-width="5"/><circle cx="50" cy="66" r="2.5" fill="#fff"/></g>'
    + '<path d="M14 62a38 38 0 0 0 22 26M36 88l-11 1M36 88l-4-10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    '0 0 100 100',
  ),
};
